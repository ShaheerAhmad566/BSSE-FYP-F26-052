"""Pose based behaviour analysis.

Har frame mein YOLO-pose se har banda (track ID + 17 keypoints) milta hai. Yahan se hum:
  * aggression score (raw + EMA smoothing)  — tez haath/paon, doosre bande ki taraf zor se harkat
  * hand raise  — banda haath sar se upar utha kar rakhe (customer waiter ko bula raha hai)
  * fall        — banda achanak gir jaye
nikalte hain. Ye sab sirf "review ke liye indication" hain, saboot nahi.
"""
from __future__ import annotations

import math
from collections import deque
from dataclasses import dataclass, field

import numpy as np

# COCO keypoint index
NOSE, L_SH, R_SH, L_EL, R_EL, L_WR, R_WR, L_HIP, R_HIP, L_KN, R_KN, L_AN, R_AN = 0, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16
SKELETON = [(5, 7), (7, 9), (6, 8), (8, 10), (5, 6), (5, 11), (6, 12), (11, 12), (11, 13), (13, 15), (12, 14), (14, 16), (0, 1), (0, 2), (1, 3), (2, 4), (0, 5), (0, 6)]
KP_CONF = 0.35


@dataclass
class Thresholds:
    aggr_on: float = 0.55        # EMA is se upar → AGGRESSIVE
    aggr_off: float = 0.35       # is se neeche (kuch der) → NORMAL
    aggr_min_on_s: float = 0.6   # itni der upar rahe tab alert
    aggr_min_off_s: float = 2.0
    ema_tau_s: float = 0.45      # smoothing (seconds)
    limb_speed_lo: float = 1.0   # body-heights / second — is se kam normal harkat
    limb_speed_hi: float = 3.5   # is se zyada bohat tez (maar/dhakka)
    hand_raise_s: float = 1.5
    hand_raise_cooldown_s: float = 60.0
    fall_cooldown_s: float = 30.0


@dataclass
class Track:
    tid: int
    hist: deque = field(default_factory=lambda: deque(maxlen=48))  # (t, kps[17,2], conf[17], box[4])
    raise_since: float | None = None
    last_raise_event: float = -1e9
    upright_at: float | None = None
    lying_since: float | None = None
    last_fall_event: float = -1e9
    score: float = 0.0
    labels: list = field(default_factory=list)
    last_seen: float = 0.0


@dataclass
class Event:
    type: str          # aggression | hand_raise | fall
    severity: str
    score: float
    track_ids: list
    summary: str


def _norm(v, lo, hi):
    return float(min(1.0, max(0.0, (v - lo) / (hi - lo))))


def _ok(conf, *idx):
    return all(conf[i] >= KP_CONF for i in idx)


class BehaviourAnalyzer:
    def __init__(self, th: Thresholds | None = None, detections: dict | None = None):
        self.th = th or Thresholds()
        self.det = {"aggression": True, "handRaise": True, "fall": True, **(detections or {})}
        self.tracks: dict[int, Track] = {}
        self.ema = 0.0
        self.raw = 0.0
        self.status = "NORMAL"
        self._above_since: float | None = None
        self._below_since: float | None = None
        self._last_t: float | None = None
        self.aggr_ids: set[int] = set()

    # ------------------------------------------------------------------
    def update(self, t: float, people: list[tuple[int, np.ndarray, np.ndarray, np.ndarray]]) -> list[Event]:
        """people: [(track_id, kps[17,2], conf[17], box[x1,y1,x2,y2])]. Returns new events."""
        events: list[Event] = []
        seen = set()
        for tid, kps, conf, box in people:
            tr = self.tracks.get(tid) or self.tracks.setdefault(tid, Track(tid))
            tr.hist.append((t, kps.astype(np.float32), conf.astype(np.float32), box.astype(np.float32)))
            tr.last_seen = t
            tr.labels = []
            seen.add(tid)
        # purane tracks hatao
        for tid in [k for k, v in self.tracks.items() if t - v.last_seen > 3.0]:
            del self.tracks[tid]

        active = [self.tracks[i] for i in seen]
        # ---- per person limb speed ----
        for tr in active:
            tr.score = self._person_motion(tr)

        # ---- interaction: do bande qareeb aur ek tezi se doosre ki taraf ----
        raw = 0.0
        ids = set()
        for i, a in enumerate(active):
            alone = 0.45  # akela banda tez harkat kare to kam score (shayad dance / stretch)
            best = a.score * alone
            for b in active[i + 1:] + active[:i]:
                c = self._closeness(a, b)
                if c <= 0:
                    continue
                toward = self._toward(a, b)
                s = a.score * (0.55 + 0.45 * c) * (0.6 + 0.4 * toward)
                if b.score > 0.4:  # dono taraf se harkat (hath-pai)
                    s = min(1.0, s + 0.25 * b.score * c)
                if s > best:
                    best = s
            if best > 0.45:
                ids.add(a.tid)
            raw = max(raw, best)
        self.raw = float(raw)
        dt = 0.08 if self._last_t is None else max(1e-3, min(1.0, t - self._last_t))
        self._last_t = t
        alpha = 1 - math.exp(-dt / self.th.ema_tau_s)
        self.ema = float(self.ema + alpha * (self.raw - self.ema))

        # ---- status with hysteresis ----
        if self.det.get("aggression", True):
            if self.status == "NORMAL":
                if self.ema >= self.th.aggr_on:
                    self._above_since = self._above_since if self._above_since is not None else t
                    if t - self._above_since >= self.th.aggr_min_on_s:
                        self.status = "AGGRESSIVE"
                        self._below_since = None
                        self.aggr_ids = set(ids) or {tr.tid for tr in active if tr.score > 0.3}
                        events.append(Event("aggression", "high" if self.ema > 0.75 else "medium", round(self.ema, 3),
                                            sorted(self.aggr_ids), f"Fast/aggressive movement — {len(active)} people in frame"))
                else:
                    self._above_since = None
            else:
                self.aggr_ids |= ids
                if self.ema < self.th.aggr_off:
                    self._below_since = self._below_since if self._below_since is not None else t
                    if t - self._below_since >= self.th.aggr_min_off_s:
                        self.status = "NORMAL"
                        self._above_since = None
                        self.aggr_ids = set()
                else:
                    self._below_since = None
        for tr in active:
            if tr.tid in self.aggr_ids and self.status == "AGGRESSIVE":
                tr.labels.append("AGGRESSIVE")

        # ---- hand raise / fall ----
        for tr in active:
            if self.det.get("handRaise", True):
                ev = self._hand_raise(tr, t)
                if ev:
                    events.append(ev)
            if self.det.get("fall", True):
                ev = self._fall(tr, t)
                if ev:
                    events.append(ev)
        return events

    # ------------------------------------------------------------------
    @staticmethod
    def _scale(box, kps, conf):
        h = float(box[3] - box[1])
        if _ok(conf, L_SH, R_SH, L_HIP, R_HIP):
            torso = np.linalg.norm((kps[L_SH] + kps[R_SH]) / 2 - (kps[L_HIP] + kps[R_HIP]) / 2)
            h = max(h, 3.0 * float(torso))
        return max(h, 40.0)

    def _person_motion(self, tr: Track) -> float:
        """0..1 — haath/paon kitni tezi se chal rahe hain (jism ki apni chaal minus karke)."""
        h = list(tr.hist)
        if len(h) < 3:
            return 0.0
        t1, k1, c1, b1 = h[-1]
        s = self._scale(b1, k1, c1)

        def center(k, c, b):
            if _ok(c, L_HIP, R_HIP):
                return (k[L_HIP] + k[R_HIP]) / 2
            return np.array([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2])

        # pichle 4 frame-pairs (~0.3s) ki speeds; doosri sab se bari (ek frame ka jitter ignore)
        limb_speeds, torso_speeds = [], []
        for (ta, ka, ca, ba), (tb, kb, cb, bb) in zip(h[-5:-1], h[-4:]):
            dt = tb - ta
            if dt <= 1e-3 or dt > 0.5:
                continue
            body_v = (center(kb, cb, bb) - center(ka, ca, ba)) / dt
            torso_speeds.append(float(np.linalg.norm(body_v)) / s)
            best = 0.0
            for j in (L_WR, R_WR, L_EL, R_EL, L_AN, R_AN):
                if cb[j] >= KP_CONF and ca[j] >= KP_CONF:
                    v = (kb[j] - ka[j]) / dt - body_v
                    w = 1.0 if j in (L_WR, R_WR) else (0.8 if j in (L_AN, R_AN) else 0.6)
                    best = max(best, w * float(np.linalg.norm(v)) / s)
            limb_speeds.append(best)
        if not limb_speeds:
            return 0.0
        limb_speeds.sort()
        robust = limb_speeds[-2] if len(limb_speeds) >= 2 else limb_speeds[-1] * 0.6
        limb = _norm(robust, self.th.limb_speed_lo, self.th.limb_speed_hi)
        torso_speeds.sort()
        torso = _norm(torso_speeds[-2] if len(torso_speeds) >= 2 else 0.0, 1.5, 4.0)  # achanak jhatka / dhakka
        ext = 0.0  # bazoo seedha aage (punch extension)
        for sh, el, wr in ((L_SH, L_EL, L_WR), (R_SH, R_EL, R_WR)):
            if _ok(c1, sh, el, wr):
                reach = float(np.linalg.norm(k1[wr] - k1[sh])) / s
                ext = max(ext, _norm(reach, 0.28, 0.45))
        return float(min(1.0, 0.8 * limb + 0.25 * torso + 0.2 * ext * limb))

    @staticmethod
    def _center(tr: Track):
        _, k, c, b = tr.hist[-1]
        return np.array([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]), float(b[3] - b[1])

    def _closeness(self, a: Track, b: Track) -> float:
        ca, ha = self._center(a)
        cb, hb = self._center(b)
        d = float(np.linalg.norm(ca - cb)) / max(1.0, 0.5 * (ha + hb))
        return _norm(1.0 - d, 0.0, 0.6)  # d<0.4 → 1, d>=1 → 0

    def _toward(self, a: Track, b: Track) -> float:
        """a ka haath b ki taraf ja raha hai? 0..1"""
        if len(a.hist) < 2:
            return 0.5
        _, k1, c1, _ = a.hist[-1]
        _, k0, c0, _ = a.hist[-2]
        cb, _ = self._center(b)
        best = 0.0
        for j in (L_WR, R_WR):
            if c1[j] >= KP_CONF and c0[j] >= KP_CONF:
                v = k1[j] - k0[j]
                d = cb - k0[j]
                nv, nd = np.linalg.norm(v), np.linalg.norm(d)
                if nv > 1e-3 and nd > 1e-3:
                    best = max(best, float(np.dot(v, d) / (nv * nd)))
        return max(0.0, best)

    def _hand_raise(self, tr: Track, t: float) -> Event | None:
        _, k, c, b = tr.hist[-1]
        up = False
        for sh, el, wr in ((L_SH, L_EL, L_WR), (R_SH, R_EL, R_WR)):
            if _ok(c, sh, wr) and c[NOSE] >= KP_CONF:
                s = self._scale(b, k, c)
                if k[wr][1] < k[NOSE][1] - 0.04 * s and (c[el] < KP_CONF or k[el][1] < k[sh][1]):
                    up = True
        calm = tr.score < 0.35
        if up and calm:
            tr.raise_since = tr.raise_since if tr.raise_since is not None else t
            tr.labels.append("HAND RAISED")
            if t - tr.raise_since >= self.th.hand_raise_s and t - tr.last_raise_event > self.th.hand_raise_cooldown_s:
                tr.last_raise_event = t
                return Event("hand_raise", "low", 0.5, [tr.tid], f"ID {tr.tid} raised a hand to call staff (a waiter should attend)")
        else:
            tr.raise_since = None
        return None

    def _fall(self, tr: Track, t: float) -> Event | None:
        _, k, c, b = tr.hist[-1]
        w, h = float(b[2] - b[0]), float(b[3] - b[1])
        aspect = w / max(1.0, h)
        if aspect < 0.75:
            tr.upright_at = t
            tr.lying_since = None
            return None
        if aspect > 1.25:
            tr.lying_since = tr.lying_since if tr.lying_since is not None else t
            tr.labels.append("DOWN")
            # pehle khara tha aur 2 sec ke andar leta → gira
            fell_fast = tr.upright_at is not None and tr.lying_since - tr.upright_at < 2.0
            if fell_fast and t - tr.lying_since >= 1.0 and t - tr.last_fall_event > self.th.fall_cooldown_s:
                tr.last_fall_event = t
                return Event("fall", "high", 0.8, [tr.tid], f"ID {tr.tid} fell / is on the ground — check immediately")
        return None
