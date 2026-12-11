"""Video sources: CCTV (RTSP), IP-camera apps / HTTP MJPEG, USB webcam, video file, mobile browser (relay)."""
from __future__ import annotations

import logging
import os
import threading
import time

import cv2
import numpy as np

log = logging.getLogger("source")

# RTSP ke liye TCP (UDP pe Wi-Fi par frames toot-te hain) + 5 sec timeout
os.environ.setdefault("OPENCV_FFMPEG_CAPTURE_OPTIONS", "rtsp_transport;tcp|stimeout;5000000|timeout;5000000")


class FrameSource:
    """Background thread hamesha latest frame rakhta hai — AI slow ho to purane frames jama nahi hote (lag nahi)."""

    def __init__(self, cam_id: str, source_type: str, url: str, loop_file: bool = True):
        self.cam_id, self.type, self.url = cam_id, source_type, url
        self.loop_file = loop_file
        self.frame: np.ndarray | None = None
        self.frame_t = 0.0
        self.seq = 0
        self.status, self.message = "connecting", ""
        self._stop = threading.Event()
        self._lock = threading.Lock()
        self.src_fps = 0.0
        self.th: threading.Thread | None = None

    def start(self):
        if self.type == "mobile":
            self.status, self.message = "connecting", "Open the camera link on the phone"
            return self
        self.th = threading.Thread(target=self._run, name=f"src-{self.cam_id}", daemon=True)
        self.th.start()
        return self

    def stop(self):
        self._stop.set()

    def push_jpeg(self, data: bytes):
        """mobile relay se aaya frame"""
        img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
        if img is not None:
            self._set(img)
            self.status, self.message = "online", ""

    def _set(self, img):
        with self._lock:
            self.frame, self.frame_t = img, time.time()
            self.seq += 1

    def read(self):
        with self._lock:
            return self.seq, self.frame, self.frame_t

    def check_stale(self, max_age=6.0):
        if self.status == "online" and time.time() - self.frame_t > max_age:
            self.status, self.message = "offline", "No frames received"

    def _open(self):
        if self.type == "webcam":
            idx = int(self.url or 0)
            cap = cv2.VideoCapture(idx, cv2.CAP_DSHOW) if os.name == "nt" else cv2.VideoCapture(idx)
        elif self.type in ("rtsp", "http", "file"):
            cap = cv2.VideoCapture(self.url, cv2.CAP_FFMPEG)
        else:
            raise ValueError(f"Unknown source type {self.type}")
        if not cap.isOpened():
            raise ConnectionError("Could not open camera — check URL / username / password / network")
        cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
        return cap

    def _run(self):
        backoff = 2.0
        while not self._stop.is_set():
            try:
                self.status, self.message = "connecting", ""
                cap = self._open()
                fps = cap.get(cv2.CAP_PROP_FPS) or 0
                self.src_fps = fps if 1 <= fps <= 120 else 25.0
                is_file = self.type == "file"
                period = 1.0 / self.src_fps
                fails = 0
                backoff = 2.0
                nxt = time.time()
                while not self._stop.is_set():
                    ok, img = cap.read()
                    if not ok or img is None:
                        if is_file and self.loop_file:
                            cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                            continue
                        fails += 1
                        if fails > 25:
                            raise ConnectionError("No frames coming from the stream")
                        time.sleep(0.04)
                        continue
                    fails = 0
                    self._set(img)
                    self.status, self.message = "online", ""
                    if is_file:  # file ko real-time speed pe chalao
                        nxt += period
                        time.sleep(max(0.0, nxt - time.time()))
                cap.release()
            except Exception as e:  # noqa: BLE001
                self.status, self.message = "error", str(e)[:180]
                log.warning("[%s] %s — %ss baad dobara koshish", self.cam_id, e, int(backoff))
                self._stop.wait(backoff)
                backoff = min(30.0, backoff * 1.6)
