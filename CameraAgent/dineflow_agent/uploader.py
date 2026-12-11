"""Incidents backend ko bhejna — internet band ho to 'outbox' folder mein rakh kar baad mein dobara."""
from __future__ import annotations

import json
import logging
import os
import queue
import shutil
import threading
import time

import requests

log = logging.getLogger("uploader")


class Uploader:
    def __init__(self, api_url: str, key: str, outbox: str, offline: bool = False):
        self.api, self.key, self.outbox, self.offline = api_url.rstrip("/"), key, outbox, offline
        os.makedirs(outbox, exist_ok=True)
        self.q: queue.Queue = queue.Queue()
        threading.Thread(target=self._loop, daemon=True, name="uploader").start()

    def submit(self, meta: dict, clip: str, snap: str):
        self.q.put((meta, clip, snap))

    def _send(self, meta, clip, snap) -> bool:
        if self.offline:
            return False
        try:
            with open(clip, "rb") as fc, open(snap, "rb") as fs:
                r = requests.post(f"{self.api}/camera/agent/incidents", headers={"x-agent-key": self.key}, data=meta,
                                  files={"clip": (os.path.basename(clip), fc, "video/mp4"), "snapshot": (os.path.basename(snap), fs, "image/jpeg")}, timeout=60)
            if r.status_code < 300:
                log.info("Incident uploaded: %s", meta.get("type"))
                return True
            if 400 <= r.status_code < 500 and r.status_code not in (401, 403, 408, 429):
                log.error("Server rejected incident (%s): %s", r.status_code, r.text[:200])
                return True  # dobara bhejne ka faida nahi
            log.warning("Upload failed %s: %s", r.status_code, r.text[:200])
        except Exception as e:  # noqa: BLE001
            log.warning("Upload failed (network): %s", e)
        return False

    def _park(self, meta, clip, snap):
        d = os.path.join(self.outbox, f"{int(time.time() * 1000)}")
        os.makedirs(d, exist_ok=True)
        shutil.copy2(clip, d)
        shutil.copy2(snap, d)
        with open(os.path.join(d, "meta.json"), "w", encoding="utf-8") as f:
            json.dump({"meta": meta, "clip": os.path.basename(clip), "snap": os.path.basename(snap)}, f)

    def _retry_outbox(self):
        for name in sorted(os.listdir(self.outbox)):
            d = os.path.join(self.outbox, name)
            try:
                with open(os.path.join(d, "meta.json"), encoding="utf-8") as f:
                    j = json.load(f)
            except Exception:  # noqa: BLE001
                continue
            if self._send(j["meta"], os.path.join(d, j["clip"]), os.path.join(d, j["snap"])):
                shutil.rmtree(d, ignore_errors=True)
            else:
                break

    def _loop(self):
        last_retry = 0.0
        while True:
            try:
                meta, clip, snap = self.q.get(timeout=5)
                if not self._send(meta, clip, snap) and not self.offline:
                    self._park(meta, clip, snap)
            except queue.Empty:
                pass
            if not self.offline and time.time() - last_retry > 30:
                last_retry = time.time()
                self._retry_outbox()
