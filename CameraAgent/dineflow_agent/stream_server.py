"""Local live view (LAN): http://<agent-pc-ip>:8765/stream/<camera_id>  — MJPEG, kisi bhi browser mein."""
from __future__ import annotations

import json
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


class StreamServer:
    def __init__(self, port: int, workers: dict, token: str = ""):
        self.port, self.workers, self.token = port, workers, token
        srv = self

        class H(BaseHTTPRequestHandler):
            def log_message(self, *a):  # quiet
                pass

            def _hdr(self, code=200, ctype="application/json"):
                self.send_response(code)
                self.send_header("Content-Type", ctype)
                self.send_header("Access-Control-Allow-Origin", "*")
                self.send_header("Cache-Control", "no-store")
                self.end_headers()

            def do_GET(self):  # noqa: N802
                path, _, qs = self.path.partition("?")
                parts = [p for p in path.split("/") if p]
                if srv.token and f"t={srv.token}" not in qs and parts[:1] != ["health"]:
                    self._hdr(401); self.wfile.write(b'{"error":"token"}'); return
                if parts == ["health"] or not parts:
                    self._hdr(); self.wfile.write(json.dumps({"ok": True, "cameras": {k: w.state() for k, w in srv.workers.items()}}).encode()); return
                if len(parts) == 2 and parts[0] in ("stream", "snapshot") and parts[1] in srv.workers:
                    w = srv.workers[parts[1]]
                    if parts[0] == "snapshot":
                        jpg = w.latest_jpeg
                        if not jpg:
                            self._hdr(503); return
                        self._hdr(ctype="image/jpeg"); self.wfile.write(jpg); return
                    self.send_response(200)
                    self.send_header("Content-Type", "multipart/x-mixed-replace; boundary=frame")
                    self.send_header("Access-Control-Allow-Origin", "*")
                    self.send_header("Cache-Control", "no-store")
                    self.end_headers()
                    last = None
                    try:
                        while True:
                            jpg = w.latest_jpeg
                            if jpg is not None and jpg is not last:
                                last = jpg
                                self.wfile.write(b"--frame\r\nContent-Type: image/jpeg\r\nContent-Length: " + str(len(jpg)).encode() + b"\r\n\r\n" + jpg + b"\r\n")
                            time.sleep(0.03)
                    except (BrokenPipeError, ConnectionResetError, OSError):
                        return
                self._hdr(404); self.wfile.write(b'{"error":"not found"}')

        self.httpd = ThreadingHTTPServer(("0.0.0.0", port), H)
        self.httpd.daemon_threads = True

    def start(self):
        threading.Thread(target=self.httpd.serve_forever, daemon=True, name="stream").start()
        return self
