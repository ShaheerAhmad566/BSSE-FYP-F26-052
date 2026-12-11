"use client";
import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import type { Socket } from "socket.io-client";
import { cameraApi, cameraSocket } from "@/app/_lib/camera";

// Mobile phone ko CCTV camera banana — koi app nahi, sirf browser.
// Phone ke frames (JPEG, ~6 fps) backend ke zariye restaurant ke Camera Agent tak jate hain, wahan AI chalta hai.
type Facing = "environment" | "user";
const SIZES = { low: 480, medium: 640, high: 960 } as const;

export default function MobileCameraPage() {
  const { id } = useParams<{ id: string }>();
  const token = useSearchParams().get("t") ?? "";
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sock = useRef<Socket | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const loop = useRef<number | null>(null);
  const [cam, setCam] = useState<{ name: string } | null>(null);
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const [facing, setFacing] = useState<Facing>("environment");
  const [quality, setQuality] = useState<keyof typeof SIZES>("medium");
  const [fps, setFps] = useState(6);
  const [sent, setSent] = useState(0);
  const [link, setLink] = useState<"connecting" | "online" | "offline">("connecting");
  const [agentOnline, setAgentOnline] = useState(false);

  useEffect(() => {
    cameraApi.mobile(id, token).then(setCam).catch((e) => setError((e as Error).message));
  }, [id, token]);

  const stop = () => {
    if (loop.current) window.clearInterval(loop.current);
    loop.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    sock.current?.disconnect();
    sock.current = null;
    setRunning(false);
  };
  useEffect(() => stop, []);

  const start = async () => {
    setError("");
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) return setError(`The browser blocks the camera on a plain http:// address. In Chrome on the phone open chrome://flags/#unsafely-treat-insecure-origin-as-secure, add ${window.location.origin}, set it to Enabled, tap Relaunch and open this link again. (On a live HTTPS domain this step is not needed.)`);
    try {
      const w = SIZES[quality];
      const ms = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: w }, height: { ideal: Math.round((w * 9) / 16) } }, audio: false });
      stream.current = ms;
      if (video.current) { video.current.srcObject = ms; await video.current.play(); }
      // screen band na ho
      try { await (navigator as Navigator & { wakeLock?: { request: (t: string) => Promise<unknown> } }).wakeLock?.request("screen"); } catch { /* optional */ }
      const s = cameraSocket();
      sock.current = s;
      s.on("connect", async () => {
        const r = (await s.emitWithAck("mobile:join", { cameraId: id, token })) as { ok: boolean; error?: string; agentOnline?: boolean };
        if (!r.ok) { setError(r.error ?? "Invalid camera link"); stop(); return; }
        setAgentOnline(!!r.agentOnline);
        setLink("online");
      });
      s.on("disconnect", () => setLink("offline"));
      s.on("connect_error", () => setLink("offline"));
      let busy = false;
      loop.current = window.setInterval(() => {
        const v = video.current, c = canvas.current;
        if (!v || !c || busy || !s.connected || v.videoWidth === 0) return;
        const scale = Math.min(1, SIZES[quality] / v.videoWidth);
        c.width = Math.round(v.videoWidth * scale); c.height = Math.round(v.videoHeight * scale);
        c.getContext("2d")?.drawImage(v, 0, 0, c.width, c.height);
        busy = true;
        c.toBlob(async (b) => {
          if (b) { s.emit("mobile:frame", { jpeg: await b.arrayBuffer() }); setSent((n) => n + 1); }
          busy = false;
        }, "image/jpeg", 0.7);
      }, Math.round(1000 / fps));
      setRunning(true);
    } catch (e) {
      const m = (e as Error).name === "NotAllowedError" ? "Camera permission denied — allow it in browser settings" : (e as Error).message;
      setError(m); stop();
    }
  };

  const restart = (fn: () => void) => { const was = running; stop(); fn(); if (was) setTimeout(() => void start(), 300); };

  return (
    <div style={{ minHeight: "100dvh", background: "#0b0b0b", color: "#fff", fontFamily: "system-ui, sans-serif", padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div><div style={{ fontWeight: 700 }}>DineFlow Camera</div><div style={{ fontSize: 13, opacity: 0.7 }}>{cam?.name ?? "…"}</div></div>
        <span style={{ fontSize: 12, padding: "4px 10px", borderRadius: 99, background: running && link === "online" ? "#16a34a" : "#6b7280" }}>
          {running ? (link === "online" ? "● LIVE" : "Reconnecting…") : "OFF"}
        </span>
      </div>
      <div style={{ position: "relative", borderRadius: 12, overflow: "hidden", background: "#000", aspectRatio: "16/9" }}>
        <video ref={video} muted playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        {!running && <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", opacity: 0.7, fontSize: 14 }}>Camera is off</div>}
      </div>
      <canvas ref={canvas} style={{ display: "none" }} />
      {error && <div style={{ background: "#7f1d1d", padding: 10, borderRadius: 8, fontSize: 14 }}>{error}</div>}
      {running && !agentOnline && link === "online" && <div style={{ background: "#78350f", padding: 10, borderRadius: 8, fontSize: 13 }}>The restaurant&apos;s Camera Agent is offline — video will be sent, but AI will run only when the agent is online.</div>}
      {cam && (running
        ? <button onClick={stop} style={btn("#dc2626")}>Stop camera</button>
        : <button onClick={() => void start()} style={btn("#16a34a")}>Start camera</button>)}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, fontSize: 13 }}>
        <label>Camera<select value={facing} onChange={(e) => restart(() => setFacing(e.target.value as Facing))} style={sel}><option value="environment">Back</option><option value="user">Front</option></select></label>
        <label>Quality<select value={quality} onChange={(e) => restart(() => setQuality(e.target.value as keyof typeof SIZES))} style={sel}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
        <label>FPS<select value={fps} onChange={(e) => restart(() => setFps(Number(e.target.value)))} style={sel}>{[3, 6, 10].map((f) => <option key={f} value={f}>{f}</option>)}</select></label>
      </div>
      <div style={{ fontSize: 12, opacity: 0.6 }}>Frames sent: {sent} • Keep the phone on a charger and stand with the screen on. Closing this page stops the camera.</div>
    </div>
  );
}

const btn = (bg: string) => ({ background: bg, color: "#fff", border: 0, borderRadius: 10, padding: "14px 16px", fontSize: 16, fontWeight: 700 });
const sel = { display: "block", width: "100%", marginTop: 4, padding: 8, borderRadius: 8, background: "#1f2937", color: "#fff", border: "1px solid #374151" };
