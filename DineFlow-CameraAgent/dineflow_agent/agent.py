"""DineFlow Camera Edge Agent.

Restaurant ke PC pe chalta hai:
  python -m dineflow_agent.agent                 # config.json se, backend se cameras le kar
  python -m dineflow_agent.agent --demo video.mp4  # bina backend ke: video pe AI chala kar annotated video + incidents
"""
from __future__ import annotations

import argparse
import json
import logging
import os
import socket
import sys
import threading
import time

import requests

from . import __version__
from .stream_server import StreamServer
from .uploader import Uploader
from .worker import CameraWorker

log = logging.getLogger("agent")
DEFAULTS = {
    "api_url": "http://localhost:4000/api", "agent_key": "", "stream_port": 8765, "stream_token": "",
    "model": "yolo11n-pose.pt", "imgsz": 640, "conf": 0.35, "device": "", "process_fps": 12, "preview_fps": 2,
    "pre_seconds": 8, "post_seconds": 6, "max_clip_seconds": 60, "data_dir": "data", "offline": False,
    "local_cameras": [], "thresholds": {}, "loop_files": True,
}


def load_cfg(path: str) -> dict:
    cfg = dict(DEFAULTS)
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            cfg.update(json.load(f))
    cfg["clips_dir"] = os.path.join(cfg["data_dir"], "clips")
    cfg["outbox_dir"] = os.path.join(cfg["data_dir"], "outbox")
    return cfg


def lan_ip() -> str:
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:  # noqa: BLE001
        return "127.0.0.1"


class Agent:
    def __init__(self, cfg: dict):
        self.cfg = cfg
        self.workers: dict[str, CameraWorker] = {}
        self.cam_sig: dict[str, str] = {}
        self.uploader = Uploader(cfg["api_url"], cfg["agent_key"], cfg["outbox_dir"], offline=cfg["offline"] or not cfg["agent_key"])
        self.sio = None
        self.http = requests.Session()
        self.http.headers["x-agent-key"] = cfg["agent_key"]

    # ---------------- cameras ----------------
    def fetch_cameras(self) -> list[dict]:
        cams = list(self.cfg.get("local_cameras") or [])
        if self.cfg["offline"] or not self.cfg["agent_key"]:
            return cams
        r = self.http.get(f"{self.cfg['api_url']}/camera/agent/config", timeout=15)
        if r.status_code in (401, 403):
            raise PermissionError(r.json().get("message", r.text))
        r.raise_for_status()
        j = r.json()
        log.info("Restaurant: %s — %d camera(s)", j.get("restaurantName"), len(j["cameras"]))
        return j["cameras"] + cams

    def sync_workers(self, cams: list[dict]):
        want = {c["id"]: c for c in cams}
        for cid in list(self.workers):
            sig = json.dumps(want.get(cid), sort_keys=True)
            if cid not in want or sig != self.cam_sig.get(cid):
                log.info("Camera stopped/changed: %s", cid)
                self.workers.pop(cid).stop()
                self.cam_sig.pop(cid, None)
        for cid, c in want.items():
            if cid not in self.workers:
                log.info("Camera start: %s (%s)", c.get("name"), c.get("sourceType"))
                self.workers[cid] = CameraWorker(c, self.cfg, self.uploader.submit, self.send_preview).start()
                self.cam_sig[cid] = json.dumps(c, sort_keys=True)

    # ---------------- socket (mobile relay + preview) ----------------
    def connect_socket(self):
        if self.cfg["offline"] or not self.cfg["agent_key"]:
            return
        import socketio
        sio = socketio.Client(reconnection=True, reconnection_delay=2, reconnection_delay_max=20, logger=False)
        base = self.cfg["api_url"].rsplit("/api", 1)[0]

        @sio.event
        def connect():
            res = sio.call("agent:join", {"key": self.cfg["agent_key"]}, timeout=10)
            log.info("Realtime connected: %s", res)

        @sio.on("cam:frame")
        def on_frame(data):
            w = self.workers.get(data.get("cameraId"))
            if w and w.source.type == "mobile" and data.get("jpeg"):
                w.source.push_jpeg(data["jpeg"])

        @sio.on("camera:changed")
        def on_changed(_data):
            threading.Thread(target=self.refresh, daemon=True).start()

        def runner():
            while True:
                try:
                    sio.connect(base, transports=["websocket"], wait_timeout=10)
                    sio.wait()
                except Exception as e:  # noqa: BLE001
                    log.warning("Realtime connect fail: %s", e)
                time.sleep(5)
        self.sio = sio
        threading.Thread(target=runner, daemon=True, name="socket").start()

    def send_preview(self, cam_id: str, jpeg: bytes):
        if self.sio is not None and self.sio.connected:
            try:
                self.sio.emit("agent:preview", {"cameraId": cam_id, "jpeg": jpeg})
            except Exception:  # noqa: BLE001
                pass

    # ---------------- loops ----------------
    def refresh(self):
        try:
            self.sync_workers(self.fetch_cameras())
        except PermissionError as e:
            log.error("Agent key / feature issue: %s", e)
        except Exception as e:  # noqa: BLE001
            log.warning("Could not get camera list: %s", e)

    def heartbeat(self):
        if self.cfg["offline"] or not self.cfg["agent_key"]:
            return
        body = {"host": socket.gethostname(), "version": __version__, "streamUrl": f"http://{lan_ip()}:{self.cfg['stream_port']}",
                "cameras": [{"id": k, "status": w.source.status, "message": w.source.message, "fps": round(w.fps, 1), "people": w.people} for k, w in self.workers.items()]}
        try:
            self.http.post(f"{self.cfg['api_url']}/camera/agent/heartbeat", json=body, timeout=10)
        except Exception as e:  # noqa: BLE001
            log.debug("heartbeat fail %s", e)

    def run(self):
        StreamServer(self.cfg["stream_port"], self.workers, self.cfg.get("stream_token", "")).start()
        log.info("Local live view: http://%s:%s/health", lan_ip(), self.cfg["stream_port"])
        self.connect_socket()
        self.refresh()
        n = 0
        while True:
            time.sleep(10)
            n += 1
            self.heartbeat()
            if n % 6 == 0:  # har minute camera list dobara
                self.refresh()


def run_demo(path: str, cfg: dict, out: str | None, show: bool):
    """Video file pe AI chalao — annotated video + incidents (data/clips) bana do. Backend ki zaroorat nahi."""
    import cv2
    cam = {"id": "demo", "name": os.path.basename(path), "sourceType": "file", "url": path}
    found = []
    w = CameraWorker(cam, cfg, lambda meta, clip, snap: found.append((meta, clip, snap)))
    cap = cv2.VideoCapture(path)
    if not cap.isOpened():
        sys.exit(f"Could not open video: {path}")
    fps = cap.get(cv2.CAP_PROP_FPS) or 25
    out = out or os.path.splitext(path)[0] + "_annotated.mp4"
    writer = None
    i = 0
    t_start = time.time()
    while True:
        ok, img = cap.read()
        if not ok:
            break
        t = i / fps
        i += 1
        tic = time.time()
        ann, events = w.process(img, t)
        w.fps = 0.9 * w.fps + 0.1 * (1 / max(1e-3, time.time() - tic)) if w.fps else 1 / max(1e-3, time.time() - tic)
        w.handle(ann, events, t)
        if writer is None:
            import imageio_ffmpeg
            h, wd = ann.shape[:2]
            writer = imageio_ffmpeg.write_frames(out, (wd - wd % 2, h - h % 2), fps=fps, pix_fmt_in="bgr24", codec="libx264", macro_block_size=2,
                                                 output_params=["-preset", "veryfast", "-crf", "24", "-movflags", "+faststart"], ffmpeg_log_level="error")
            writer.send(None)
        writer.send(np.ascontiguousarray(ann[: ann.shape[0] - ann.shape[0] % 2, : ann.shape[1] - ann.shape[1] % 2]))
        if show:
            cv2.imshow("DineFlow AI", ann)
            if cv2.waitKey(1) & 0xFF == 27:
                break
    # khula hua event band karo
    for rec in list(w.recorder.active):
        w.recorder.active.remove(rec)
        w._finish(rec)
    if writer:
        writer.close()
    time.sleep(0.5)
    print(json.dumps({"frames": i, "seconds": round(time.time() - t_start, 1), "annotated": out,
                      "incidents": [{"type": m["type"], "severity": m["severity"], "score": m["score"], "start": m["startedAt"], "clip": c} for m, c, _ in found]}, indent=1))


import numpy as np  # noqa: E402  (demo writer)


def main():
    ap = argparse.ArgumentParser(description="DineFlow Camera Edge Agent")
    ap.add_argument("--config", default="config.json")
    ap.add_argument("--demo", help="run AI on a video file and write an annotated video")
    ap.add_argument("--out")
    ap.add_argument("--show", action="store_true", help="show a window during the demo")
    ap.add_argument("--log-file", help="also write logs to this file (used when running in the background)")
    a = ap.parse_args()
    args_pre, _ = ap.parse_known_args()
    if args_pre.log_file or sys.stdout is None:  # pythonw.exe (background) has no console
        lf = args_pre.log_file or os.path.join("data", "agent.log")
        os.makedirs(os.path.dirname(lf) or ".", exist_ok=True)
        fh = open(lf, "a", encoding="utf-8", buffering=1)
        sys.stdout = sys.stdout or fh
        sys.stderr = sys.stderr or fh
        logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s", datefmt="%Y-%m-%d %H:%M:%S",
                            handlers=[logging.StreamHandler(fh)])
    else:
        logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s", datefmt="%H:%M:%S")
    cfg = load_cfg(a.config)
    if a.demo:
        return run_demo(a.demo, cfg, a.out, a.show)
    if not cfg["agent_key"] and not cfg["local_cameras"]:
        sys.exit("Set agent_key in config.json (Restaurant panel → Camera Monitoring → Agent key) or local_cameras.")
    Agent(cfg).run()


if __name__ == "__main__":
    main()
