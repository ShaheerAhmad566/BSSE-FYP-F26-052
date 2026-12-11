"""Frame par CCTV style overlay — sample jaisa: skeleton, ID box, info panel, AGGRESSION ALERT."""
from __future__ import annotations

import time

import cv2
import numpy as np

from .analyzer import KP_CONF, SKELETON

PALETTE = [(0, 140, 255), (230, 180, 40), (200, 90, 220), (90, 200, 90), (60, 60, 240), (0, 215, 255), (255, 120, 120), (170, 120, 255), (120, 255, 220), (255, 160, 60)]  # BGR


def color_for(tid: int):
    return PALETTE[tid % len(PALETTE)]


def draw(frame: np.ndarray, people, analyzer, frame_no: int, t_rel: float, fps: float, cam_name: str) -> np.ndarray:
    img = frame
    H, W = img.shape[:2]
    sc = max(0.5, min(1.6, W / 960))
    th = max(1, int(round(2 * sc)))
    # ---- people ----
    for tid, kps, conf, box in people:
        col = color_for(tid)
        tr = analyzer.tracks.get(tid)
        labels = tr.labels if tr else []
        bad = "AGGRESSIVE" in labels or "DOWN" in labels
        bcol = (0, 0, 255) if bad else col
        x1, y1, x2, y2 = [int(v) for v in box]
        cv2.rectangle(img, (x1, y1), (x2, y2), bcol, th)
        tag = f"ID: {tid}"
        (tw, tht), _ = cv2.getTextSize(tag, cv2.FONT_HERSHEY_SIMPLEX, 0.55 * sc, th)
        cv2.rectangle(img, (x1, max(0, y1 - tht - 8)), (x1 + tw + 8, y1), bcol, -1)
        cv2.putText(img, tag, (x1 + 4, y1 - 5), cv2.FONT_HERSHEY_SIMPLEX, 0.55 * sc, (0, 0, 0), th, cv2.LINE_AA)
        for a, b in SKELETON:
            if conf[a] >= KP_CONF and conf[b] >= KP_CONF:
                cv2.line(img, tuple(int(v) for v in kps[a]), tuple(int(v) for v in kps[b]), col, th + 1, cv2.LINE_AA)
        for j in range(17):
            if conf[j] >= KP_CONF:
                cv2.circle(img, tuple(int(v) for v in kps[j]), max(2, th + 1), (255, 255, 255), -1, cv2.LINE_AA)
        if labels:
            txt = " | ".join(dict.fromkeys(labels))
            cv2.putText(img, txt, (x1, min(H - 5, y2 + int(18 * sc))), cv2.FONT_HERSHEY_SIMPLEX, 0.5 * sc, bcol, th, cv2.LINE_AA)

    # ---- info panel (top-left) ----
    aggressive = analyzer.status == "AGGRESSIVE"
    lines = [
        (f"Frame: {frame_no}   t= {t_rel:.2f}s", (255, 255, 255)),
        (f"People: {len(people)}     FPS: {fps:.1f}", (255, 255, 255)),
        (f"Aggression (raw): {analyzer.raw:.2f}", (255, 255, 255)),
        (f"Aggression (EMA): {analyzer.ema:.2f}", (255, 255, 255)),
        (f"Status: {analyzer.status}", (0, 0, 255) if aggressive else (0, 220, 0)),
    ]
    fs = 0.55 * sc
    lh = int(24 * sc)
    pw = int(300 * sc)
    overlay = img.copy()
    cv2.rectangle(overlay, (0, 0), (pw, lh * len(lines) + int(10 * sc)), (30, 30, 30), -1)
    cv2.addWeighted(overlay, 0.55, img, 0.45, 0, img)
    for i, (txt, col) in enumerate(lines):
        bold = i == len(lines) - 1
        cv2.putText(img, txt, (int(8 * sc), int(20 * sc) + i * lh), cv2.FONT_HERSHEY_SIMPLEX, fs * (1.15 if bold else 1), col, th + (1 if bold else 0), cv2.LINE_AA)

    # ---- camera name + clock (bottom-left) ----
    stamp = f"{cam_name}  {time.strftime('%d-%m-%Y %H:%M:%S')}"
    cv2.putText(img, stamp, (int(8 * sc), H - int(10 * sc)), cv2.FONT_HERSHEY_SIMPLEX, 0.5 * sc, (0, 0, 0), th + 2, cv2.LINE_AA)
    cv2.putText(img, stamp, (int(8 * sc), H - int(10 * sc)), cv2.FONT_HERSHEY_SIMPLEX, 0.5 * sc, (255, 255, 255), th, cv2.LINE_AA)

    # ---- alert ----
    if aggressive:
        cv2.rectangle(img, (0, 0), (W - 1, H - 1), (0, 0, 255), max(4, int(8 * sc)))
        txt = "AGGRESSION ALERT"
        fsz = 1.1 * sc
        (tw, tht), _ = cv2.getTextSize(txt, cv2.FONT_HERSHEY_DUPLEX, fsz, th + 1)
        x = (W - tw) // 2
        cv2.putText(img, txt, (x, int(40 * sc)), cv2.FONT_HERSHEY_DUPLEX, fsz, (0, 0, 255), th + 1, cv2.LINE_AA)
    return img
