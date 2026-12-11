"""Ek camera ka poora kaam: frame lo → YOLO pose + tracking → behaviour analysis → overlay → recording → incident."""
from __future__ import annotations

import logging
import threading
import time
from datetime import datetime, timezone

import cv2
import numpy as np

from .analyzer import BehaviourAnalyzer, Thresholds
from .overlay import draw
from .recorder import ClipRecorder
from .sources import FrameSource

log = logging.getLogger("worker")
_model_lock = threading.Lock()


def load_model(path: str):
    from ultralytics import YOLO
    with _model_lock:
        return YOLO(path)


class CameraWorker:
    def __init__(self, cam: dict, cfg: dict, on_incident, on_preview=None):
        self.cam = cam
        self.id, self.name = cam["id"], cam.get("name", cam["id"])
        self.cfg = cfg
        self.on_incident, self.on_preview = on_incident, on_preview
        self.source = FrameSource(self.id, cam.get("sourceType", "rtsp"), str(cam.get("url", "")), loop_file=cfg.get("loop_files", True))
        self.analyzer = BehaviourAnalyzer(Thresholds(**cfg.get("thresholds", {})), cam.get("detections"))
        self.recorder = ClipRecorder(cfg.get("pre_seconds", 8), cfg.get("post_seconds", 6), cfg.get("max_clip_seconds", 60), cfg["clips_dir"])
        self.model = None
        self.latest_jpeg: bytes | None = None
        self.fps = 0.0
        self.people = 0
        self.frame_no = 0
        self._stop = threading.Event()
        self._t0 = None
        self._last_preview = 0.0

    def state(self):
        return {"status": self.source.status, "message": self.source.message, "fps": round(self.fps, 1), "people": self.people,
                "aggression": round(self.analyzer.ema, 2), "alert": self.analyzer.status}

    def start(self):
        self.source.start()
        threading.Thread(target=self._run, name=f"ai-{self.id}", daemon=True).start()
        return self

    def stop(self):
        self._stop.set()
        self.source.stop()

    # ------------------------------------------------------------------
    def process(self, img: np.ndarray, t: float):
        """Ek frame process karo (agent aur demo dono yahi use karte hain). Returns (annotated, events)."""
        if self.model is None:
            self.model = load_model(self.cfg.get("model", "yolo11n-pose.pt"))
        if self._t0 is None:
            self._t0 = t
        res = self.model.track(img, persist=True, tracker=self.cfg.get("tracker", "bytetrack.yaml"), classes=[0],
                               conf=self.cfg.get("conf", 0.35), imgsz=self.cfg.get("imgsz", 640), verbose=False,
                               device=self.cfg.get("device") or None)[0]
        people = []
        if res.boxes is not None and res.boxes.id is not None and res.keypoints is not None:
            ids = res.boxes.id.int().cpu().numpy()
            boxes = res.boxes.xyxy.cpu().numpy()
            kxy = res.keypoints.xy.cpu().numpy()
            kc = res.keypoints.conf.cpu().numpy() if res.keypoints.conf is not None else np.ones(kxy.shape[:2])
            for i in range(len(ids)):
                people.append((int(ids[i]), kxy[i], kc[i], boxes[i]))
        events = self.analyzer.update(t, people)
        self.people = len(people)
        self.frame_no += 1
        out = draw(img.copy(), people, self.analyzer, self.frame_no, t - self._t0, self.fps, self.name)
        return out, events

    def _run(self):
        target = float(self.cfg.get("process_fps", 12))
        min_dt = 1.0 / target if target > 0 else 0
        last_seq = -1
        last_t = None
        while not self._stop.is_set():
            self.source.check_stale()
            seq, img, ft = self.source.read()
            if img is None or seq == last_seq:
                time.sleep(0.01)
                continue
            now = time.time()
            if last_t is not None and now - last_t < min_dt:
                time.sleep(min(0.01, min_dt - (now - last_t)))
                continue
            last_seq = seq
            try:
                annotated, events = self.process(img, ft)
            except Exception as e:  # noqa: BLE001
                log.exception("[%s] AI error: %s", self.id, e)
                time.sleep(1)
                continue
            if last_t is not None:
                inst = 1.0 / max(1e-3, now - last_t)
                self.fps = inst if self.fps == 0 else 0.9 * self.fps + 0.1 * inst
            last_t = now
            self.handle(annotated, events, ft)

    def handle(self, annotated, events, t):
        ok, jpg = cv2.imencode(".jpg", annotated, [cv2.IMWRITE_JPEG_QUALITY, 78])
        if ok:
            self.latest_jpeg = jpg.tobytes()
        for ev in events:
            key = "aggression" if ev.type == "aggression" else f"{ev.type}-{ev.track_ids[0] if ev.track_ids else 0}"
            self.recorder.begin(key, t, {"camera_id": self.id, "type": ev.type, "severity": ev.severity, "score": ev.score,
                                         "track_ids": ev.track_ids, "summary": ev.summary, "people": self.people,
                                         "started_at": datetime.fromtimestamp(t, timezone.utc).isoformat()})
            log.warning("[%s] EVENT %s (%s) score=%.2f ids=%s", self.name, ev.type, ev.severity, ev.score, ev.track_ids)
        active = {"aggression"} if self.analyzer.status == "AGGRESSIVE" else set()
        # hand raise / fall: jab tak label laga hai event "active"
        for tid, tr in self.analyzer.tracks.items():
            if "HAND RAISED" in tr.labels:
                active.add(f"hand_raise-{tid}")
            if "DOWN" in tr.labels:
                active.add(f"fall-{tid}")
        for rec in self.recorder.add(t, annotated, active):
            if rec["meta"]["type"] == "aggression":
                rec["meta"]["score"] = max(rec["meta"]["score"], round(self.analyzer.ema, 3))
            threading.Thread(target=self._finish, args=(rec,), daemon=True).start()
        if self.on_preview and t - self._last_preview >= 1.0 / max(0.2, self.cfg.get("preview_fps", 2)):
            self._last_preview = t
            small = annotated
            if small.shape[1] > 640:
                small = cv2.resize(small, (640, int(small.shape[0] * 640 / small.shape[1])), interpolation=cv2.INTER_AREA)
            ok, pj = cv2.imencode(".jpg", small, [cv2.IMWRITE_JPEG_QUALITY, 65])
            if ok:
                self.on_preview(self.id, pj.tobytes())

    def _finish(self, rec):
        try:
            clip, snap, dur = self.recorder.write(rec)
            m = rec["meta"]
            meta = {"cameraId": self.id, "type": m["type"], "severity": m["severity"], "score": str(m["score"]), "people": str(m["people"]),
                    "trackIds": ",".join(str(i) for i in m["track_ids"]), "summary": m["summary"], "startedAt": m["started_at"], "durationSec": f"{dur:.1f}"}
            self.on_incident(meta, clip, snap)
        except Exception as e:  # noqa: BLE001
            log.exception("[%s] clip save failed: %s", self.id, e)
