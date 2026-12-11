"""Incident clip recording — event se pehle (pre-buffer) aur baad ki video MP4 (H.264, browser mein chalti hai)."""
from __future__ import annotations

import logging
import os
import threading
import time
from collections import deque

import cv2
import numpy as np

log = logging.getLogger("recorder")

try:
    import imageio_ffmpeg  # bundled ffmpeg (Windows pe bhi)
except Exception:  # noqa: BLE001
    imageio_ffmpeg = None


class ClipRecorder:
    def __init__(self, pre_s: float, post_s: float, max_s: float, out_dir: str, max_width: int = 960):
        self.pre_s, self.post_s, self.max_s = pre_s, post_s, max_s
        self.out_dir = out_dir
        self.max_width = max_width
        os.makedirs(out_dir, exist_ok=True)
        self.buf: deque = deque()  # (t, jpeg)
        self.active: list[dict] = []
        self._lock = threading.Lock()

    def add(self, t: float, frame: np.ndarray, still_active_ids: set[str]):
        h, w = frame.shape[:2]
        if w > self.max_width:
            frame = cv2.resize(frame, (self.max_width, int(h * self.max_width / w)), interpolation=cv2.INTER_AREA)
        ok, jpg = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
        if not ok:
            return []
        jpg = jpg.tobytes()
        with self._lock:
            self.buf.append((t, jpg))
            while self.buf and t - self.buf[0][0] > self.pre_s:
                self.buf.popleft()
            done = []
            for rec in self.active:
                rec["frames"].append((t, jpg))
                if rec["key"] in still_active_ids:
                    rec["last_active"] = t
                end = rec["last_active"] + self.post_s
                if t >= end or t - rec["start"] >= self.max_s:
                    done.append(rec)
            for rec in done:
                self.active.remove(rec)
        return done

    def begin(self, key: str, t: float, meta: dict):
        with self._lock:
            for rec in self.active:
                if rec["key"] == key:  # wahi event chal raha hai
                    rec["last_active"] = t
                    return rec
            rec = {"key": key, "start": t, "last_active": t, "frames": list(self.buf), "meta": meta}
            self.active.append(rec)
            return rec

    def write(self, rec: dict) -> tuple[str, str, float]:
        frames = rec["frames"]
        if len(frames) < 2:
            raise ValueError("not enough frames in clip")
        dur = frames[-1][0] - frames[0][0]
        fps = max(2.0, min(30.0, (len(frames) - 1) / max(0.1, dur)))
        stamp = time.strftime("%Y%m%d_%H%M%S", time.localtime(rec["start"]))
        base = os.path.join(self.out_dir, f"{rec['meta'].get('camera_id', 'cam')}_{rec['meta'].get('type', 'event')}_{stamp}")
        first = cv2.imdecode(np.frombuffer(frames[0][1], np.uint8), cv2.IMREAD_COLOR)
        h, w = first.shape[:2]
        w2, h2 = w - w % 2, h - h % 2
        mp4 = base + ".mp4"
        if imageio_ffmpeg is not None:
            wr = imageio_ffmpeg.write_frames(mp4, (w2, h2), fps=fps, codec="libx264", pix_fmt_in="bgr24", pix_fmt_out="yuv420p",
                                             quality=None, bitrate=None, macro_block_size=2,
                                             output_params=["-preset", "veryfast", "-crf", "26", "-movflags", "+faststart"], ffmpeg_log_level="error")
            wr.send(None)
            for _, jpg in frames:
                img = cv2.imdecode(np.frombuffer(jpg, np.uint8), cv2.IMREAD_COLOR)
                if img.shape[1] != w2 or img.shape[0] != h2:
                    img = cv2.resize(img, (w2, h2))
                wr.send(np.ascontiguousarray(img))
            wr.close()
        else:  # fallback — kuch browsers mein na chale
            vw = cv2.VideoWriter(mp4, cv2.VideoWriter_fourcc(*"mp4v"), fps, (w2, h2))
            for _, jpg in frames:
                img = cv2.imdecode(np.frombuffer(jpg, np.uint8), cv2.IMREAD_COLOR)
                vw.write(cv2.resize(img, (w2, h2)))
            vw.release()
        # snapshot: event start wala frame
        idx = min(range(len(frames)), key=lambda i: abs(frames[i][0] - rec["start"]))
        snap = base + ".jpg"
        with open(snap, "wb") as f:
            f.write(frames[idx][1])
        return mp4, snap, dur
