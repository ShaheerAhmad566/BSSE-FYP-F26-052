"""Synthetic skeleton tests for the behaviour analyzer (no camera / model needed).
Run:  python -m pytest tests -q   (ya)  python tests/test_analyzer.py
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from dineflow_agent.analyzer import BehaviourAnalyzer  # noqa: E402

FPS = 12


def person(cx, top, h=300, arm=None, wrist=None, lying=False):
    """Simple standing skeleton (COCO 17). arm=(dx,dy) offsets right wrist from shoulder in px."""
    k = np.zeros((17, 2), np.float32)
    s = h
    nose = (cx, top + 0.08 * s)
    k[0] = nose; k[1] = (cx - 8, top + 0.06 * s); k[2] = (cx + 8, top + 0.06 * s); k[3] = (cx - 15, top + 0.07 * s); k[4] = (cx + 15, top + 0.07 * s)
    k[5] = (cx - 0.12 * s, top + 0.2 * s); k[6] = (cx + 0.12 * s, top + 0.2 * s)
    k[7] = (cx - 0.15 * s, top + 0.36 * s); k[8] = (cx + 0.15 * s, top + 0.36 * s)
    k[9] = (cx - 0.15 * s, top + 0.5 * s); k[10] = (cx + 0.15 * s, top + 0.5 * s)
    k[11] = (cx - 0.08 * s, top + 0.52 * s); k[12] = (cx + 0.08 * s, top + 0.52 * s)
    k[13] = (cx - 0.08 * s, top + 0.75 * s); k[14] = (cx + 0.08 * s, top + 0.75 * s)
    k[15] = (cx - 0.08 * s, top + s); k[16] = (cx + 0.08 * s, top + s)
    if wrist is not None:
        k[10] = (k[6][0] + wrist[0], k[6][1] + wrist[1])
        k[8] = ((k[6][0] + k[10][0]) / 2, (k[6][1] + k[10][1]) / 2)
    box = np.array([cx - 0.2 * s, top, cx + 0.2 * s, top + s], np.float32)
    if lying:  # rotate 90°: wide box
        k = np.stack([cx - 0.5 * s + (k[:, 1] - top), top + s - 0.2 * s + (k[:, 0] - cx) * 0.5], 1).astype(np.float32)
        box = np.array([cx - 0.5 * s, top + 0.7 * s, cx + 0.5 * s, top + s], np.float32)
    return k, np.ones(17, np.float32), box


def run(frames):
    a = BehaviourAnalyzer()
    events = []
    max_ema = 0
    for i, people in enumerate(frames):
        t = i / FPS
        evs = a.update(t, [(tid, k, c, b) for tid, (k, c, b) in people])
        events += [(round(t, 2), e.type) for e in evs]
        max_ema = max(max_ema, a.ema)
    return a, events, max_ema


def test_calm_standing_no_alert():
    fr = [[(1, person(300, 100)), (2, person(520, 100))] for _ in range(FPS * 6)]
    a, ev, m = run(fr)
    assert not ev and a.status == "NORMAL" and m < 0.2, (ev, m)


def test_normal_talking_gestures_no_alert():
    fr = []
    for i in range(FPS * 8):  # haath halke halke hilana (baat karna)
        dx = 40 + 15 * math.sin(i * 0.5)
        fr.append([(1, person(300, 100, wrist=(dx, 140))), (2, person(480, 100))])
    a, ev, m = run(fr)
    assert not [e for e in ev if e[1] == "aggression"], (ev, m)


def test_punching_between_two_people_alerts():
    fr = []
    for i in range(FPS * 6):
        if FPS * 2 <= i < FPS * 5:  # 3 sec tak tez mukke
            ph = i % 4
            w = (150, -10) if ph in (0, 1) else (20, 130)
        else:
            w = (20, 130)
        fr.append([(1, person(300, 100, wrist=w)), (2, person(440, 100))])
    a, ev, m = run(fr)
    assert ("aggression" in [e[1] for e in ev]), (ev, m)


def test_hand_raise_event():
    fr = [[(1, person(300, 100, wrist=(10, -150)))] for _ in range(FPS * 3)]
    a, ev, m = run(fr)
    assert [e for e in ev if e[1] == "hand_raise"], ev
    assert not [e for e in ev if e[1] == "aggression"], ev


def test_fall_event():
    fr = [[(1, person(300, 100))] for _ in range(FPS * 2)] + [[(1, person(300, 100, lying=True))] for _ in range(FPS * 3)]
    a, ev, m = run(fr)
    assert [e for e in ev if e[1] == "fall"], ev


if __name__ == "__main__":
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            try:
                fn(); print("PASS", name)
            except AssertionError as e:
                print("FAIL", name, e)
