"use client";
import { useState } from "react";
import { api } from "../_lib/api";
import { useStore } from "../_lib/store";
import { useDraft } from "../_lib/hooks";
import { Button, Field, IconAction, Input, NumberInput, PageHeader, Progress, SaveBar, Select, StatCard, Toggle, ToggleRow, useToast } from "../_components/ui";
import { RestaurantCell } from "../_components/data/helpers";
import { useValidation, v } from "../_lib/validate";


export default function AISettingsPage() {
  const { db, setSection, mutate } = useStore();
  const toast = useToast();
  const { draft: d, set, dirty, reset, commit } = useDraft(db.ai);
  const [q, setQ] = useState("");
  const [chat, setChat] = useState<{ me: boolean; text: string }[]>([{ me: false, text: `Hello! I am ${db.ai.voiceName.split(" ")[0]}. ${db.ai.questions[0] ?? "How are you?"}` }]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [adv, setAdv] = useState({ restaurantId: db.restaurants[0]?.id ?? "", question: "How can I increase my sales?", answer: "", source: "", loading: false });
  const totalUsage = Object.values(d.usage).reduce((a, b) => a + b, 0);

  const vd = useValidation(d, (x) => ({ maxMinutes: v.range(x.maxMinutes, 1, 60, "Max conversation"), monthlyLimit: v.min(x.monthlyLimit, 0, "Monthly request limit") }));
  const save = () => { if (!vd.validate()) return toast("Please fix the highlighted fields", "error"); setSection("ai", d, { action: "AI settings update", target: "AI", module: "AI" }); commit(); toast("AI settings save"); };
  // Backend ka /api/ai/chat — API key ho to asli LLM, warna offline jawab
  const send = async () => {
    if (!msg.trim() || busy) return;
    const text = msg.trim();
    const history = chat.map((c) => ({ role: c.me ? "user" : "assistant", content: c.text }));
    setChat((c) => [...c, { me: true, text }]);
    setMsg("");
    setBusy(true);
    try {
      const res = await api<{ reply: string }>("/ai/chat", { method: "POST", body: { message: text, history } });
      setChat((c) => [...c, { me: false, text: res.reply }]);
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };
  const askAdvisor = async () => {
    if (!adv.question.trim()) return;
    setAdv((a) => ({ ...a, loading: true, answer: "" }));
    try {
      const res = await api<{ answer: string; source: string }>("/ai/advisor", { method: "POST", body: { restaurantId: adv.restaurantId, question: adv.question } });
      setAdv((a) => ({ ...a, answer: res.answer, source: res.source, loading: false }));
    } catch (e) {
      toast((e as Error).message, "error");
      setAdv((a) => ({ ...a, loading: false }));
    }
  };
  const toggleRestaurant = (rid: string, key: "aiVoiceAgent" | "aiAdvisor" | "strategyGuide", v: boolean) =>
    mutate((x) => ({ ...x, restaurants: x.restaurants.map((r) => (r.id === rid ? { ...r, features: { ...r.features, [key]: v } } : r)) }), { action: `${key} ${v ? "on" : "off"}`, target: db.restaurants.find((r) => r.id === rid)?.name ?? "", module: "AI" });

  return (
    <>
      <PageHeader title="AI Settings" subtitle="Settings for the AI Voice Agent, Business Advisor and Strategy Guide" />
      <div className="grid g4">
        <StatCard label="Voice agent restaurants" value={db.restaurants.filter((r) => r.features.aiVoiceAgent).length} icon="mic" />
        <StatCard label="Advisor restaurants" value={db.restaurants.filter((r) => r.features.aiAdvisor).length} icon="bot" />
        <StatCard label="AI requests this month" value={totalUsage.toLocaleString()} icon="sparkles" />
        <StatCard label="Monthly limit" value={d.monthlyLimit.toLocaleString()} icon="zap" />
      </div>
      <div className="grid g2">
        <div className="card">
          <div className="card-head"><div className="card-title">AI Voice Agent</div><Toggle checked={d.voiceEnabled} onChange={(v) => set("voiceEnabled", v)} /></div>
          <div className="form-grid">
            <Field label="Voice"><Select value={d.voiceName} onChange={(v) => set("voiceName", v)} options={["Ayesha (Female, Urdu)", "Ali (Male, Urdu)", "Sara (Female, English)", "Omar (Male, English)"].map((x) => ({ value: x, label: x }))} /></Field>
            <Field label="Language"><Select value={d.voiceLanguage} onChange={(v) => set("voiceLanguage", v)} options={["Urdu", "English", "Urdu + English", "Punjabi + Urdu"].map((x) => ({ value: x, label: x }))} /></Field>
            <Field label="Personality" full><Input value={d.personality} onChange={(v) => set("personality", v)} /></Field>
            <Field label="Max conversation (minutes)" error={vd.errors.maxMinutes}><NumberInput value={d.maxMinutes} onChange={(v) => set("maxMinutes", v)} /></Field>
            <Field label="Voice ordering"><div className="toggle-row"><span className="small muted">Voice ordering</span><Toggle checked={d.voiceOrdering} onChange={(v) => set("voiceOrdering", v)} /></div></Field>
          </div>
          <div className="label mt16 mb8">Agent questions (to the customer)</div>
          <div className="list">
            {d.questions.map((x, i) => (
              <div key={i} className="list-item"><span className="grow small">{x}</span><IconAction icon="trash" title="Remove" danger onClick={() => set("questions", d.questions.filter((_, j) => j !== i))} /></div>
            ))}
          </div>
          <div className="flex gap8 mt8"><Input value={q} onChange={setQ} placeholder="Type a new question..." onKeyDown={(e) => { if (e.key === "Enter" && q.trim()) { set("questions", [...d.questions, q.trim()]); setQ(""); } }} /><Button icon="plus" onClick={() => { if (q.trim()) { set("questions", [...d.questions, q.trim()]); setQ(""); } }}>Add</Button></div>
        </div>
        <div className="card">
          <div className="card-head"><div><div className="card-title">Voice Agent Test</div><div className="card-sub">Demo conversation with a customer</div></div><Button size="sm" variant="ghost" icon="refresh" onClick={() => setChat([chat[0]])}>Reset</Button></div>
          <div className="chat inner" style={{ height: 300, overflowY: "auto" }}>
            {chat.map((c, i) => <div key={i} className={`bubble ${c.me ? "me" : ""}`}>{c.text}</div>)}
            {busy && <div className="bubble muted">typing...</div>}
          </div>
          <div className="flex gap8 mt8"><Input value={msg} onChange={setMsg} placeholder="Type as the customer..." onKeyDown={(e) => e.key === "Enter" && void send()} /><Button icon="send" disabled={busy} onClick={() => void send()}>Send</Button></div>
        </div>
      </div>
      <div className="grid g2">
        <div className="card">
          <div className="card-head"><div className="card-title">Business Advisor & Strategy Guide</div></div>
          <div className="flex col gap8">
            <ToggleRow title="AI Business Advisor (for owners)" desc="AI insights on sales, slow items and peak hours" checked={d.advisorEnabled} onChange={(v) => set("advisorEnabled", v)} />
            <ToggleRow title="Strategy Guide (for customers)" desc="Business guidance while waiting" checked={d.strategyEnabled} onChange={(v) => set("strategyEnabled", v)} />
            <div className="form-grid mt8">
              <Field label="LLM model"><Select value={d.advisorModel} onChange={(v) => set("advisorModel", v)} options={["Claude / GPT (LLM API)", "Claude", "GPT", "Gemini"].map((x) => ({ value: x, label: x }))} /></Field>
              <Field label="Monthly request limit" error={vd.errors.monthlyLimit}><NumberInput value={d.monthlyLimit} onChange={(v) => set("monthlyLimit", v)} /></Field>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-head"><div className="card-title">Restaurant-wise AI Access & Usage</div></div>
          <div className="table-wrap"><table className="tbl" style={{ minWidth: 520 }}>
            <thead><tr><th>Restaurant</th><th>Voice</th><th>Advisor</th><th>Guide</th><th>Usage</th></tr></thead>
            <tbody>
              {db.restaurants.map((r) => (
                <tr key={r.id}>
                  <td><RestaurantCell id={r.id} /></td>
                  <td><Toggle small checked={!!r.features.aiVoiceAgent} onChange={(v) => toggleRestaurant(r.id, "aiVoiceAgent", v)} /></td>
                  <td><Toggle small checked={!!r.features.aiAdvisor} onChange={(v) => toggleRestaurant(r.id, "aiAdvisor", v)} /></td>
                  <td><Toggle small checked={!!r.features.strategyGuide} onChange={(v) => toggleRestaurant(r.id, "strategyGuide", v)} /></td>
                  <td style={{ width: 150 }}><Progress value={((d.usage[r.id] ?? 0) / (d.monthlyLimit || 1)) * 100} small /><div className="tiny muted">{d.usage[r.id] ?? 0} req</div></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </div>
      </div>
      <div className="card">
        <div className="card-head"><div><div className="card-title">AI Business Advisor — Test</div><div className="card-sub">The owner&apos;s question about the restaurant&apos;s real data (last 30 days). Without an API key, a rule-based answer is given.</div></div></div>
        <div className="grid" style={{ gridTemplateColumns: "220px minmax(0,1fr) auto", alignItems: "end" }}>
          <Field label="Restaurant"><Select value={adv.restaurantId} onChange={(v) => setAdv({ ...adv, restaurantId: v })} options={db.restaurants.map((r) => ({ value: r.id, label: r.name }))} /></Field>
          <Field label="Sawal"><Input value={adv.question} onChange={(v) => setAdv({ ...adv, question: v })} onKeyDown={(e) => e.key === "Enter" && void askAdvisor()} /></Field>
          <Button icon="sparkles" disabled={adv.loading} onClick={() => void askAdvisor()}>{adv.loading ? "Thinking..." : "Ask"}</Button>
        </div>
        {adv.answer && <div className="inner mt12 small" style={{ whiteSpace: "pre-wrap" }}><div className="tiny muted mb8">Source: {adv.source === "llm" ? "LLM API" : "Offline rules"}</div>{adv.answer}</div>}
      </div>
      <SaveBar dirty={dirty} onSave={save} onReset={reset} />
    </>
  );
}
