"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/app/_lib/store";
import { API_URL } from "@/app/_lib/api";
import { Badge, Button, EmptyState, Field, FieldError, Icon, Input, Modal, NumberInput, Select, Seg, Textarea, Toggle, ToggleRow, useConfirm, useToast } from "@/app/_components/ui";
import { fmtDateTime, qrUrl, timeAgo } from "@/app/_lib/utils";
import { cameraApi, cameraSocket, DETECTIONS, INCIDENT_LABEL, media, SOURCE_LABEL, type AgentInfo, type Camera, type Incident, type SourceType } from "@/app/_lib/camera";
import { useRA } from "../../_components/context";
import Guard from "../../_components/Guard";
import { useLocalState } from "../../_components/useLocalState";
import { clean, first, v } from "@/app/_lib/validate";

// Camera Monitoring (AI) — CCTV + mobile cameras, pose AI (Edge Agent), incidents with recorded clip.
// Har alert "indication for review" hai — faisla owner/manager karta hai (SRS CV-03).
type Filter = "needs-review" | "confirmed" | "dismissed" | "all";
const URL_HELP: Record<SourceType, string> = {
  rtsp: "Hikvision: rtsp://admin:PASS@192.168.1.64:554/Streaming/Channels/102 • Dahua: rtsp://admin:PASS@192.168.1.108:554/cam/realmonitor?channel=1&subtype=1 • DVR/NVR: change the channel number",
  http: "Android 'IP Webcam' app: http://192.168.1.30:8080/video • DroidCam: http://192.168.1.30:4747/video",
  webcam: "Webcam number on the agent PC — usually 0",
  mobile: "No URL needed — after saving, open the link / QR on the phone",
  file: "Path of the video on the agent PC, e.g. C:\\DineFlow\\demo.mp4 (for testing)",
};
const EMPTY = { name: "", location: "", sourceType: "rtsp" as SourceType, url: "", detections: { aggression: true, handRaise: true, fall: true } as Record<string, boolean> };

export default function CameraPage() {
  const { log } = useStore();
  const { restaurant: r, role } = useRA();
  const toast = useToast();
  const confirm = useConfirm();
  const [cams, setCams] = useState<Camera[]>([]);
  const [agent, setAgent] = useState<AgentInfo | null>(null);
  const [incs, setIncs] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState<Filter>("needs-review");
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [seenAt, setSeenAt] = useState<Record<string, number>>({}); // last preview frame time per camera
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 2000); return () => clearInterval(t); }, []);
  const [form, setForm] = useState<typeof EMPTY & { id?: string } | null>(null);
  const [pair, setPair] = useState<{ name: string; path: string } | null>(null);
  const isLocal = typeof window !== "undefined" && ["localhost", "127.0.0.1"].includes(window.location.hostname);
  const [lanIp, setLanIp] = useState(() => { try { return localStorage.getItem("df_lan_ip") ?? ""; } catch { return ""; } });
  const lanErr = isLocal && lanIp && !/^(\d{1,3}\.){3}\d{1,3}$/.test(lanIp.trim()) ? "Enter an IP like 192.168.1.5" : "";
  const pairLink = pair ? (isLocal ? (lanIp.trim() && !lanErr ? `http://${lanIp.trim()}:${window.location.port || "80"}${pair.path}` : "") : `${window.location.origin}${pair.path}`) : "";
  const [agentKey, setAgentKey] = useState<string | null>(null);
  const [open, setOpen] = useState<Incident | null>(null);
  const [saving, setSaving] = useState<string>("");
  const [note, setNote] = useState("");
  const [cfg, setCfg] = useLocalState(`ra-cam-cfg-${r.id}`, { notice: true, retentionDays: 7, ownerOnly: true, sound: true });
  const urls = useRef<Record<string, string>>({});
  const [camTried, setCamTried] = useState(false);
  const [noteErr, setNoteErr] = useState("");
  const camErrors = (f: typeof EMPTY & { id?: string }) => clean({
    name: first(v.required(f.name, "Camera name"), v.minLen(f.name, 2, "Camera name"), v.maxLen(f.name, 60, "Camera name"),
      cams.some((c) => c.id !== f.id && c.name.trim().toLowerCase() === f.name.trim().toLowerCase()) ? "A camera with this name already exists" : ""),
    url: f.sourceType === "mobile" ? "" : first(
      v.required(f.url, f.sourceType === "webcam" ? "Webcam number" : "Stream URL"),
      f.sourceType === "rtsp" && f.url.trim() && !/^rtsp:\/\/\S+$/i.test(f.url.trim()) ? "RTSP URL must start with rtsp:// (e.g. rtsp://admin:pass@192.168.1.64:554/...)" : "",
      f.sourceType === "http" && f.url.trim() && !/^https?:\/\/\S+$/i.test(f.url.trim()) ? "URL must start with http:// or https://" : "",
      f.sourceType === "webcam" && f.url.trim() && !/^\d{1,2}$/.test(f.url.trim()) ? "Enter the webcam number (0, 1, 2 …)" : "",
    ),
    detections: Object.values(f.detections).some(Boolean) ? "" : "Enable at least one AI detection",
  });
  const camErr = camTried && form ? camErrors(form) : {};

  const load = useCallback(async () => {
    try {
      const [l, i] = await Promise.all([cameraApi.list(r.id), cameraApi.incidents(r.id)]);
      setCams(l.cameras); setAgent(l.agent); setIncs(i); setErr("");
    } catch (e) { setErr((e as Error).message); }
    setLoading(false);
  }, [r.id]);

  useEffect(() => {
    void load(); // eslint-disable-line react-hooks/set-state-in-effect -- data fetch on mount
    const s = cameraSocket();
    s.on("connect", () => s.emit("join", { restaurantId: r.id }));
    s.on("camera:preview", (d: { cameraId: string; jpeg: ArrayBuffer }) => {
      const u = URL.createObjectURL(new Blob([d.jpeg], { type: "image/jpeg" }));
      const old = urls.current[d.cameraId];
      urls.current[d.cameraId] = u;
      setPreviews((p) => ({ ...p, [d.cameraId]: u }));
      setSeenAt((p) => ({ ...p, [d.cameraId]: Date.now() }));
      if (old) setTimeout(() => URL.revokeObjectURL(old), 2000);
    });
    s.on("camera:incident", (inc: Incident) => {
      setIncs((p) => [inc, ...p.filter((x) => x.id !== inc.id)]);
      toast(`⚠ ${INCIDENT_LABEL[inc.type]} — ${inc.cameraName}`, inc.severity === "high" ? "error" : "info");
      if (cfg.sound) { try { const a = new AudioContext(); const o = a.createOscillator(); o.frequency.value = 880; o.connect(a.destination); o.start(); o.stop(a.currentTime + 0.25); } catch { /* no audio */ } }
    });
    s.on("camera:incident-updated", (inc: Incident) => setIncs((p) => p.map((x) => (x.id === inc.id ? inc : x))));
    s.on("camera:status", () => void cameraApi.list(r.id).then((l) => { setCams(l.cameras); setAgent(l.agent); }).catch(() => undefined));
    s.on("camera:changed", () => void load());
    const iv = setInterval(() => void cameraApi.list(r.id).then((l) => { setCams(l.cameras); setAgent(l.agent); }).catch(() => undefined), 20000);
    const held = urls.current;
    return () => { s.disconnect(); clearInterval(iv); Object.values(held).forEach((u) => URL.revokeObjectURL(u)); };
  }, [r.id, load, toast, cfg.sound]);

  const shown = useMemo(() => incs.filter((i) => filter === "all" || i.status === filter), [incs, filter]);
  const pending = incs.filter((i) => i.status === "needs-review").length;
  const online = cams.filter((c) => c.enabled && c.status === "online" && !!agent?.connected && !!previews[c.id] && now - (seenAt[c.id] ?? 0) < 10000).length;

  const saveCam = async () => {
    if (!form) return;
    setCamTried(true);
    if (Object.keys(camErrors(form)).length) return toast("Please fix the highlighted fields", "error");
    try {
      if (form.id) {
        await cameraApi.update(form.id, { name: form.name, location: form.location, sourceType: form.sourceType, url: form.url, detections: form.detections });
        toast("Camera updated");
      } else {
        const c = await cameraApi.create(r.id, { name: form.name, location: form.location, sourceType: form.sourceType, url: form.url, detections: form.detections });
        log({ action: `Camera add: ${c.name}`, target: r.name, module: "Camera Monitoring" });
        toast("Camera added — the agent will connect within 1 minute");
        if (c.sourceType === "mobile" && c.pairToken) setPair({ name: c.name, path: `/cam/${c.id}?t=${c.pairToken}` });
      }
      setForm(null); setCamTried(false); void load();
    } catch (e) { toast((e as Error).message, "error"); }
  };

  const showPair = async (c: Camera) => {
    try { const p = await cameraApi.pair(c.id); setPair({ name: c.name, path: `/cam/${c.id}?t=${p.token}` }); }
    catch (e) { toast((e as Error).message, "error"); }
  };

  const delCam = async (c: Camera) => {
    if (!(await confirm({ title: "Camera delete", message: `Remove "${c.name}"? Existing incidents will be kept.` }))) return;
    try { await cameraApi.remove(c.id); log({ action: `Camera delete: ${c.name}`, target: r.name, module: "Camera Monitoring" }); toast("Camera deleted"); void load(); }
    catch (e) { toast((e as Error).message, "error"); }
  };

  const toggleCam = async (c: Camera, enabled: boolean) => {
    try { await cameraApi.update(c.id, { enabled }); setCams((p) => p.map((x) => (x.id === c.id ? { ...x, enabled } : x))); }
    catch (e) { toast((e as Error).message, "error"); }
  };

  const newKey = async () => {
    if (agent && !(await confirm({ title: "New agent key", message: "The old key will stop working and the agent will need the new key. Continue?", confirmText: "New key", danger: false }))) return;
    try { const k = await cameraApi.agentKey(r.id); setAgentKey(k.key); log({ action: "Camera agent key generate", target: r.name, module: "Camera Monitoring" }); }
    catch (e) { toast((e as Error).message, "error"); }
  };

  const review = async (status: Incident["status"]) => {
    if (!open) return;
    const text = note.trim() || (status === "confirmed" ? "Confirmed after watching the video" : status === "dismissed" ? "Marked as a false alarm" : "Moved back to review");
    if (note.trim() && note.trim().length < 3) { setNoteErr("Review note must be at least 3 characters"); return; }
    setSaving(status);
    try {
      const u = await cameraApi.review(open.id, { status, note: text, reviewedBy: role });
      setIncs((p) => p.map((x) => (x.id === u.id ? u : x)));
      log({ action: `Camera incident ${status}: ${text}`, target: `${open.cameraName} / ${INCIDENT_LABEL[open.type]}`, module: "Camera Monitoring" });
      toast(status === "confirmed" ? "Incident confirmed" : status === "dismissed" ? "Marked as false alarm" : "Moved back to review"); setOpen(null); setNote(""); setNoteErr("");
    } catch (e) { toast((e as Error).message, "error"); }
    finally { setSaving(""); }
  };

  const copy = (t: string) => { void navigator.clipboard?.writeText(t); toast("Copied"); };

  return (
    <Guard feature={["cameraMonitoring"]} perm="editSettings">
      {/* ---------- agent status ---------- */}
      <div className="card" style={{ borderLeft: `4px solid ${agent?.connected ? "var(--success, #16a34a)" : "var(--danger, #dc2626)"}` }}>
        <div className="flex between center wrap gap8">
          <div className="flex center gap8">
            <Icon name="camera" />
            <div>
              <div className="semi">AI Camera Agent {agent?.connected ? <Badge status="active">connected</Badge> : <Badge status="offline">{agent ? "offline" : "setup pending"}</Badge>}</div>
              <div className="tiny muted mt4">
                {agent ? <>PC: {agent.host || "—"} • v{agent.version || "?"} • last seen {agent.lastSeen ? timeAgo(agent.lastSeen) : "never"} • key {agent.keyHint}</> : "Install the DineFlow Camera Agent on the restaurant PC (cameras connect through it)."}
              </div>
            </div>
          </div>
          <div className="flex gap8 wrap">
            <Button variant="soft" icon="key" onClick={newKey}>{agent ? "New agent key" : "Create agent key"}</Button>
            <Button icon="plus" onClick={() => setForm({ ...EMPTY, detections: { ...EMPTY.detections } })}>Add camera</Button>
          </div>
        </div>
      </div>
      {err && <div className="card small" style={{ color: "var(--danger, #dc2626)" }}><Icon name="alert" size={14} /> {err}</div>}

      <div className="grid g4">
        <div className="card"><div className="tiny muted">Cameras</div><div className="h2">{cams.length}</div></div>
        <div className="card"><div className="tiny muted">Online</div><div className="h2">{online}</div></div>
        <div className="card"><div className="tiny muted">Pending review</div><div className="h2">{pending}</div></div>
        <div className="card"><div className="tiny muted">Today&apos;s incidents</div><div className="h2">{incs.filter((i) => new Date(i.startedAt).toDateString() === new Date().toDateString()).length}</div></div>
      </div>

      {/* ---------- live grid ---------- */}
      {loading ? <div className="card muted small">Loading…</div> : cams.length === 0 ? (
        <div className="card"><EmptyState icon="camera" title="No cameras" text="Add a CCTV (RTSP) camera, an IP-camera app or a mobile phone." action={<Button icon="plus" onClick={() => setForm({ ...EMPTY, detections: { ...EMPTY.detections } })}>Add camera</Button>} /></div>
      ) : (
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))" }}>
          {cams.map((c) => {
            const img = previews[c.id];
            // a frame older than 10s means the camera/agent stopped — don't keep showing a frozen picture
            const fresh = !!img && now - (seenAt[c.id] ?? 0) < 10000;
            const live = c.status === "online" && !!agent?.connected && fresh;
            return (
              <div key={c.id} className="card" style={{ padding: 10 }}>
                <div className="cam" style={{ aspectRatio: "16/9", overflow: "hidden", position: "relative", background: "#0b0b0b" }}>
                  <span className="rec" style={{ left: "auto", right: 8 }}>{!c.enabled ? "OFF" : live ? "● LIVE AI" : !agent?.connected ? "OFFLINE" : c.status === "online" ? "NO SIGNAL" : c.status.toUpperCase()}</span>
                  {live && c.enabled
                    ? <img src={img} alt={c.name} style={{ width: "100%", height: "100%", objectFit: "contain" }} /> /* eslint-disable-line @next/next/no-img-element */
                    : <div style={{ textAlign: "center", color: "#aaa" }}><Icon name={c.sourceType === "mobile" ? "phone" : "camera"} size={28} /><div className="tiny mt4">{!c.enabled ? "Disabled" : !agent?.connected ? "Agent offline" : c.status !== "online" ? (c.statusMessage || "Connecting…") : img ? "No video from the camera — check that the camera / phone app is on" : "Connecting…"}</div></div>}
                </div>
                <div className="flex between center mt8">
                  <div><div className="small semi">{c.name}</div><div className="tiny muted">{c.location || SOURCE_LABEL[c.sourceType]}{live ? ` • ${c.people} log • ${c.fps} fps` : ""}</div></div>
                  <Toggle small checked={c.enabled} onChange={(v) => void toggleCam(c, v)} />
                </div>
                <div className="flex gap4 mt8 wrap">
                  {c.sourceType === "mobile" && <Button size="xs" variant="soft" icon="qr" onClick={() => void showPair(c)}>Phone link</Button>}
                  {agent?.streamUrl && live && <Button size="xs" variant="ghost" icon="eye" onClick={() => window.open(`${agent.streamUrl}/stream/${c.id}`, "_blank")}>Full live (LAN)</Button>}
                  <Button size="xs" variant="ghost" icon="edit" onClick={() => setForm({ id: c.id, name: c.name, location: c.location, sourceType: c.sourceType, url: c.url, detections: { ...EMPTY.detections, ...c.detections } })}>Edit</Button>
                  <Button size="xs" variant="ghost" icon="trash" onClick={() => void delCam(c)}>Delete</Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ---------- incidents ---------- */}
      <div className="grid" style={{ gridTemplateColumns: "minmax(0,2fr) minmax(0,1fr)" }}>
        <div className="card">
          <div className="card-head wrap gap8">
            <div className="card-title">AI incidents (recorded)</div>
            <Seg value={filter} onChange={setFilter} items={[{ value: "needs-review", label: `Review (${pending})` }, { value: "confirmed", label: "Confirmed" }, { value: "dismissed", label: "Dismissed" }, { value: "all", label: "All" }]} />
          </div>
          {shown.length === 0 ? <div className="muted small" style={{ padding: 16 }}>No incidents in this list.</div> : (
            <div className="list">
              {shown.map((i) => (
                <div key={i.id} className="list-item" style={{ cursor: "pointer" }} onClick={() => { setOpen(i); setNote(i.reviewNote || ""); }}>
                  {i.snapshotFile
                    ? <img src={media(i.snapshotFile)} alt="" style={{ width: 96, height: 54, objectFit: "cover", borderRadius: 6, background: "#000" }} /> /* eslint-disable-line @next/next/no-img-element */
                    : <span className="stat-icon"><Icon name="alert" size={16} /></span>}
                  <div className="grow">
                    <div className="small semi">{INCIDENT_LABEL[i.type]}</div>
                    <div className="tiny muted">{i.cameraName} • {fmtDateTime(i.startedAt)} • {Math.round(i.durationSec)}s video • {i.people} log{i.trackIds ? ` • ID ${i.trackIds}` : ""}{i.type === "aggression" ? ` • score ${i.score.toFixed(2)}` : ""}</div>
                  </div>
                  <Badge status={i.severity}>{i.severity}</Badge>
                  <Badge status={i.status === "needs-review" ? "pending" : i.status === "confirmed" ? "confirmed" : "closed"}>{i.status.replace("-", " ")}</Badge>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="card">
          <div className="card-head"><div className="card-title">Privacy & rules</div></div>
          <div className="flex col gap8">
            <div className="tiny muted">The AI only looks at body movement (skeleton): fast/aggressive movement, raising a hand to call staff, and falls. Every incident is an <b>indication for review</b> — not evidence against any staff member or customer. It does not recognise faces, listen to conversations or guess intentions.</div>
            <ToggleRow title="Camera notice displayed" desc="'CCTV + AI monitoring' sign in the dining hall / kitchen" checked={cfg.notice} onChange={(v) => setCfg({ ...cfg, notice: v })} />
            <ToggleRow title="Footage visible to owner / manager only" checked={cfg.ownerOnly} onChange={(v) => setCfg({ ...cfg, ownerOnly: v })} />
            <ToggleRow title="Sound on new incident" checked={cfg.sound} onChange={(v) => setCfg({ ...cfg, sound: v })} />
            <Field label="Keep recordings for (days)" help="Set CAMERA_RETENTION_DAYS on the server to the same value"><NumberInput value={cfg.retentionDays} onChange={(v) => setCfg({ ...cfg, retentionDays: Math.max(1, Math.min(30, v)) })} /></Field>
          </div>
        </div>
      </div>

      {/* ---------- add / edit camera ---------- */}
      <Modal open={!!form} onClose={() => { setForm(null); setCamTried(false); }} title={form?.id ? "Camera edit" : "Add camera"}
        footer={<><Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button onClick={() => void saveCam()}>Save</Button></>}>
        {form && <div className="flex col gap12">
          <div className="grid g2">
            <Field label="Name" required error={camErr.name}><Input value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="Hall Camera 1" /></Field>
            <Field label="Location"><Input value={form.location} onChange={(v) => setForm({ ...form, location: v })} placeholder="Dining hall / Counter / Kitchen" /></Field>
          </div>
          <Field label="Camera type" required>
            <Select value={form.sourceType} onChange={(v) => setForm({ ...form, sourceType: v as SourceType })} options={(Object.keys(SOURCE_LABEL) as SourceType[]).map((k) => ({ value: k, label: SOURCE_LABEL[k] }))} />
          </Field>
          {form.sourceType !== "mobile" && (
            <Field label={form.sourceType === "webcam" ? "Webcam number" : "Stream URL / path"} required help={URL_HELP[form.sourceType]} error={camErr.url}>
              <Input value={form.url} onChange={(v) => setForm({ ...form, url: v })} placeholder={form.sourceType === "rtsp" ? "rtsp://admin:password@192.168.1.64:554/..." : form.sourceType === "webcam" ? "0" : ""} />
            </Field>
          )}
          {form.sourceType === "mobile" && <div className="tiny muted">{URL_HELP.mobile}</div>}
          <div>
            <div className="small semi" style={{ marginBottom: 4 }}>AI detections</div>
            <FieldError error={camErr.detections} />
            {DETECTIONS.map((d) => (
              <ToggleRow key={d.key} title={d.label} desc={d.desc} checked={form.detections[d.key] !== false} onChange={(v) => setForm({ ...form, detections: { ...form.detections, [d.key]: v } })} />
            ))}
          </div>
        </div>}
      </Modal>

      {/* ---------- mobile pairing ---------- */}
      <Modal open={!!pair} onClose={() => setPair(null)} title={`Phone camera — ${pair?.name ?? ""}`} size="sm"
        footer={<Button onClick={() => setPair(null)}>Done</Button>}>
        {pair && <div className="flex col gap8 center" style={{ textAlign: "center" }}>
          {isLocal && <div style={{ width: "100%", textAlign: "left" }}>
            <Field label="This PC's Wi-Fi IP address" error={lanErr} help="The phone can't open 'localhost'. On the PC run ipconfig and copy the IPv4 Address (e.g. 192.168.1.5). Phone and PC must be on the same Wi-Fi.">
              <Input value={lanIp} placeholder="192.168.1.5" onChange={(v) => { setLanIp(v); try { localStorage.setItem("df_lan_ip", v.trim()); } catch { /* ignore */ } }} />
            </Field>
          </div>}
          {pairLink ? <>
            <img src={qrUrl(pairLink, 220)} alt="QR" width={220} height={220} /> {/* eslint-disable-line @next/next/no-img-element */}
            <div className="tiny muted">Scan this QR code with the phone camera (or send the link). Mount the phone on a stand and keep the screen on.</div>
            <div className="flex gap8" style={{ width: "100%" }}><Input value={pairLink} onChange={() => undefined} /><Button size="sm" variant="soft" icon="copy" onClick={() => copy(pairLink)}>Copy</Button></div>
          </> : <div className="tiny muted">Enter the PC&apos;s IP address to get the QR code.</div>}
          <div className="tiny muted">This link is secret — share it with staff only.</div>
        </div>}
      </Modal>

      {/* ---------- agent key ---------- */}
      <Modal open={!!agentKey} onClose={() => setAgentKey(null)} title="Camera Agent key" size="md" footer={<Button onClick={() => setAgentKey(null)}>I have saved it</Button>}>
        {agentKey && <div className="flex col gap8">
          <div className="small">This key is shown <b>only once</b>. Paste it into the agent&apos;s <code>config.json</code> on the restaurant PC:</div>
          <div className="flex gap8"><Input value={agentKey} onChange={() => undefined} /><Button size="sm" variant="soft" icon="copy" onClick={() => copy(agentKey)}>Copy</Button></div>
          <Button icon="download" onClick={() => downloadConfig(agentKey)}>Download config.json</Button>
          <ol className="small" style={{ paddingLeft: 18, lineHeight: 1.7 }}>
            <li>Copy the DineFlow-CameraAgent folder to the PC (Python 3.10+ required).</li>
            <li>Put the downloaded <code>config.json</code> inside that folder (replace the old one). The key and server address are already filled in.</li>
            <li>Run <code>install_windows.bat</code> (first time only).</li>
            <li>Run <code>start_agent.bat</code> — the status above will change to &quot;connected&quot;.</li>
          </ol>
        </div>}
      </Modal>

      {/* ---------- incident review ---------- */}
      <Modal open={!!open} onClose={() => { setOpen(null); setNoteErr(""); }} title={open ? INCIDENT_LABEL[open.type] : ""} size="lg"
        footer={open && <>
          <Button variant="ghost" onClick={() => { setOpen(null); setNoteErr(""); }}>Close</Button>
          {open.status !== "needs-review"
            ? <Button variant="soft" disabled={!!saving} onClick={() => void review("needs-review")}>{saving === "needs-review" ? "Saving…" : "Move back to review"}</Button>
            : <>
              <Button variant="soft" disabled={!!saving} onClick={() => void review("dismissed")}>{saving === "dismissed" ? "Saving…" : "False alarm"}</Button>
              <Button disabled={!!saving} onClick={() => void review("confirmed")}>{saving === "confirmed" ? "Saving…" : "Confirm"}</Button>
            </>}
        </>}>
        {open && <div className="flex col gap12">
          {open.clipFile
            ? <video key={open.id} src={media(open.clipFile)} poster={media(open.snapshotFile)} controls autoPlay muted playsInline style={{ width: "100%", borderRadius: 8, background: "#000", maxHeight: "60vh" }} />
            : <div className="muted small">Video recording not available.</div>}
          <div className="grid g2 small">
            <div><span className="muted">Camera:</span> {open.cameraName}</div>
            <div><span className="muted">Time:</span> {fmtDateTime(open.startedAt)}</div>
            <div><span className="muted">Severity:</span> <Badge status={open.severity}>{open.severity}</Badge></div>
            <div><span className="muted">People in frame:</span> {open.people}{open.trackIds ? ` (ID ${open.trackIds})` : ""}</div>
            {open.type === "aggression" && <div><span className="muted">AI score:</span> {open.score.toFixed(2)}</div>}
            <div><span className="muted">Video:</span> {Math.round(open.durationSec)}s (before + after the event)</div>
          </div>
          <div className="tiny muted">{open.summary} — this is an AI estimate; watch the video and decide yourself.</div>
          {open.status !== "needs-review" && <div className="small"><Badge status={open.status === "confirmed" ? "confirmed" : "closed"}>{open.status}</Badge> {open.reviewedBy} • {open.reviewedAt ? fmtDateTime(open.reviewedAt) : ""}</div>}
          <Field label="Review note (optional)" error={noteErr}><Textarea value={note} onChange={(x) => { setNote(x); setNoteErr(""); }} placeholder="What did you see in the video and what action was taken (e.g. spoke to the waiter, attended the customer)" /></Field>
        </div>}
      </Modal>
    </Guard>
  );
}

function downloadConfig(key: string) {
  const cfg = {
    api_url: API_URL, agent_key: key, stream_port: 8765, model: "yolo11n-pose.pt", imgsz: 640, conf: 0.35, device: "",
    process_fps: 12, preview_fps: 2, pre_seconds: 8, post_seconds: 6, max_clip_seconds: 60, data_dir: "data",
    thresholds: { aggr_on: 0.55, aggr_off: 0.35, aggr_min_on_s: 0.6, hand_raise_s: 1.5 }, local_cameras: [],
  };
  const url = URL.createObjectURL(new Blob([JSON.stringify(cfg, null, 2)], { type: "application/json" }));
  const a = document.createElement("a"); a.href = url; a.download = "config.json"; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
