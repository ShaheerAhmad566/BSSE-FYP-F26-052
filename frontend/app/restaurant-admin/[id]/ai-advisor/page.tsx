"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/app/_lib/store";
import { api } from "@/app/_lib/api";
import { Badge, Button, Field, Input, Modal, Tabs, Textarea, useToast } from "@/app/_components/ui";
import BarChart from "@/app/_components/charts/BarChart";
import { fmtDateTime, isSameDay, money, todayISO } from "@/app/_lib/utils";
import { useRA } from "../../_components/context";
import Guard from "../../_components/Guard";
import { useLocalState } from "../../_components/useLocalState";
import { useNow } from "../../_components/useNow";

type Severity = "high" | "medium" | "low";
interface Alert { id: string; title: string; condition: string; evidence: string; scope: string; severity: Severity; recommendation: string }
interface Review { status: "acknowledged" | "investigating" | "resolved" | "dismissed"; reason: string; by: string; at: string }

const QUICK = ["How can I increase my sales?", "Which items are selling poorly?", "What should I do during rush hours?", "How can I grow delivery orders?"];
const RULES = "rules-v1.0";

export default function AIAdvisorPage() {
  const { db, log } = useStore();
  const { restaurant: r, role } = useRA();
  const toast = useToast();
  const now = useNow(60000);
  const sym = db.settings.currencySymbol;
  const [tab, setTab] = useState<"alerts" | "chat" | "forecast">("alerts");
  const [chat, setChat] = useState<{ me: boolean; text: string; source?: string }[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [reviews, setReviews] = useLocalState<Record<string, Review>>(`ra-ai-reviews-${r.id}`, {});
  const [reviewing, setReviewing] = useState<{ alert: Alert; status: Review["status"] } | null>(null);
  const [reason, setReason] = useState("");
  const [reasonErr, setReasonErr] = useState("");
  const [showClosed, setShowClosed] = useState(false);

  // ===== Evidence-backed alerts (rule based, AI-07/08) =====
  const alerts = useMemo<Alert[]>(() => {
    const out: Alert[] = [];
    const orders = db.orders.filter((o) => o.restaurantId === r.id);
    const today = orders.filter((o) => isSameDay(o.createdAt));
    db.stock.filter((s) => s.restaurantId === r.id && s.quantity <= s.minLevel).forEach((s) => out.push({
      id: `stock-${s.id}-${s.quantity}`, title: `${s.name} is low on stock`, condition: `quantity ≤ min level`, evidence: `${s.quantity} ${s.unit} left, min ${s.minLevel} ${s.unit}`, scope: `Stock / ${s.name}`,
      severity: s.quantity === 0 ? "high" : "medium", recommendation: `Order ${Math.max(s.minLevel * 2 - s.quantity, 1)} ${s.unit} from ${s.supplier || "supplier"}.`,
    }));
    db.stock.filter((s) => s.restaurantId === r.id && s.expiry && s.expiry <= todayISO(3)).forEach((s) => out.push({
      id: `exp-${s.id}-${s.expiry}`, title: `${s.name} is expiring`, condition: "expiry ≤ 3 days", evidence: `Expiry date ${s.expiry}, quantity ${s.quantity} ${s.unit}`, scope: `Stock / ${s.name}`,
      severity: s.expiry < todayISO() ? "high" : "medium", recommendation: "Use this item first or run a special offer.",
    }));
    const cancelled = today.filter((o) => o.status === "cancelled").length;
    if (today.length >= 4 && cancelled / today.length > 0.15) out.push({
      id: `cancel-${todayISO()}-${cancelled}`, title: "High cancellation rate", condition: "today's cancellation rate > 15%", evidence: `${cancelled} / ${today.length} orders cancel (${Math.round((cancelled / today.length) * 100)}%)`, scope: "Orders today",
      severity: "medium", recommendation: "Check why orders are being cancelled (late kitchen? out of stock?).",
    });
    const slow = orders.filter((o) => ["pending", "accepted", "preparing"].includes(o.status) && now - new Date(o.createdAt).getTime() > 30 * 60000);
    if (slow.length) out.push({
      id: `slow-${slow.map((o) => o.id).join("-")}`, title: "Kitchen orders are running late", condition: "active order > 30 min", evidence: slow.map((o) => `${o.number} (${Math.round((now - new Date(o.createdAt).getTime()) / 60000)}m)`).join(", "), scope: "Kitchen",
      severity: slow.length > 2 ? "high" : "medium", recommendation: "Add kitchen staff or start long-prep items first.",
    });
    const unpaid = orders.filter((o) => o.status === "served" && o.payment === "unpaid");
    if (unpaid.length) out.push({
      id: `unpaid-${unpaid.map((o) => o.id).join("-")}`, title: "Served orders not billed", condition: "status served + payment unpaid", evidence: unpaid.map((o) => `${o.number} ${money(o.total, sym)}`).join(", "), scope: "POS",
      severity: "low", recommendation: "Ask the cashier to collect payment from POS → Open bills.",
    });
    const out_ = db.items.filter((i) => i.restaurantId === r.id && !i.available);
    if (out_.length) out.push({
      id: `oos-${out_.map((i) => i.id).join("-")}`, title: `${out_.length} menu items out of stock`, condition: "menu item available = false", evidence: out_.map((i) => i.name).join(", "), scope: "Menu",
      severity: "low", recommendation: "Make items available again after restocking, otherwise sales will drop.",
    });
    return out;
  }, [db, r.id, now, sym]);

  const open = alerts.filter((a) => !reviews[a.id] || ["acknowledged", "investigating"].includes(reviews[a.id].status));
  const closed = alerts.filter((a) => reviews[a.id] && ["resolved", "dismissed"].includes(reviews[a.id].status));

  const saveReview = () => {
    if (!reviewing) return;
    if (["resolved", "dismissed"].includes(reviewing.status) && reason.trim().length < 3) { setReasonErr(reason.trim() ? "Reason must be at least 3 characters" : "A reason is required to resolve or dismiss"); return; }
    setReviews((p) => ({ ...p, [reviewing.alert.id]: { status: reviewing.status, reason: reason.trim(), by: role, at: new Date().toISOString() } }));
    log({ action: `AI alert ${reviewing.status}${reason ? `: ${reason.trim()}` : ""}`, target: `${r.name} / ${reviewing.alert.title}`, module: "AI Alerts" });
    toast(`Alert ${reviewing.status}`);
    setReviewing(null); setReason(""); setReasonErr("");
  };

  // ===== Advisor chat =====
  const ask = async (text: string) => {
    if (!text.trim() || busy) return;
    setChat((c) => [...c, { me: true, text }]);
    setQ(""); setBusy(true);
    try {
      const res = await api<{ answer: string; source: string }>("/ai/advisor", { method: "POST", body: { restaurantId: r.id, question: text } });
      setChat((c) => [...c, { me: false, text: res.answer, source: res.source }]);
    } catch {
      const valid = db.orders.filter((o) => o.restaurantId === r.id && o.status !== "cancelled");
      setChat((c) => [...c, { me: false, source: "offline", text: `Backend unavailable. Current data: ${valid.length} orders, ${money(valid.reduce((s, o) => s + o.total, 0), sym)} in sales. Show popular items at the top and add staff during rush hours.` }]);
    } finally { setBusy(false); }
  };

  // ===== Demand forecast (pichle 4 hafton ke same din ki average) =====
  const forecast = useMemo(() => {
    const valid = db.orders.filter((o) => o.restaurantId === r.id && o.status !== "cancelled");
    return Array.from({ length: 7 }, (_, i) => {
      const day = new Date(now + (i + 1) * 86400000);
      const past = [1, 2, 3, 4].map((w) => new Date(day.getTime() - w * 7 * 86400000));
      const counts = past.map((d) => valid.filter((o) => isSameDay(o.createdAt, d)).length);
      return { label: day.toLocaleDateString("en-US", { weekday: "short" }), value: Math.round((counts.reduce((a, b) => a + b, 0) / 4) * 10) / 10 };
    });
  }, [db.orders, r.id, now]);

  const sevTone = (s: Severity) => (s === "high" ? "red" : s === "medium" ? "orange" : "gray");

  return (
    <Guard feature={["aiAdvisor"]} perm="useAIAdvisor">
      <Tabs value={tab} onChange={setTab} items={[{ value: "alerts", label: "AI Alerts", icon: "alert", count: open.length }, { value: "chat", label: "Advisor Chat", icon: "sparkles" }, { value: "forecast", label: "Demand Forecast", icon: "chart" }]} />

      {tab === "alerts" && (
        <div className="card">
          <div className="card-head">
            <div><div className="card-title">Operational alerts</div><div className="card-sub">Every alert comes with its evidence. It is only an <b>indication</b> — the decision is yours.</div></div>
            <Button size="sm" variant="ghost" onClick={() => setShowClosed((s) => !s)}>{showClosed ? "Open alerts" : `Closed (${closed.length})`}</Button>
          </div>
          <div className="list">
            {(showClosed ? closed : open).map((a) => {
              const rv = reviews[a.id];
              return (
                <div key={a.id} className="inner">
                  <div className="flex between center wrap gap8">
                    <div className="flex center gap8"><Badge tone={sevTone(a.severity)}>{a.severity}</Badge><b>{a.title}</b>{rv && <Badge status={rv.status} />}</div>
                    <span className="tiny muted">{fmtDateTime(new Date(now).toISOString())} • {RULES}</span>
                  </div>
                  <dl className="kv mt8 small" style={{ gridTemplateColumns: "110px 1fr" }}>
                    <dt>Condition</dt><dd>{a.condition}</dd><dt>Evidence</dt><dd>{a.evidence}</dd><dt>Scope</dt><dd>{a.scope}</dd>
                    <dt>Recommendation</dt><dd><span className="badge purple" style={{ marginRight: 6 }}>Advice</span>{a.recommendation}</dd>
                    {rv?.reason && <><dt>Review</dt><dd>{rv.reason} — {rv.by}</dd></>}
                  </dl>
                  {!showClosed && (
                    <div className="flex gap8 mt8 wrap">
                      <Button size="xs" variant="soft" onClick={() => setReviewing({ alert: a, status: "acknowledged" })}>Acknowledge</Button>
                      <Button size="xs" variant="ghost" onClick={() => setReviewing({ alert: a, status: "investigating" })}>Investigate</Button>
                      <Button size="xs" variant="ghost" onClick={() => setReviewing({ alert: a, status: "resolved" })}>Resolve</Button>
                      <Button size="xs" variant="ghost" onClick={() => setReviewing({ alert: a, status: "dismissed" })}>Dismiss</Button>
                    </div>
                  )}
                </div>
              );
            })}
            {!(showClosed ? closed : open).length && <div className="small muted" style={{ padding: 20, textAlign: "center" }}>{showClosed ? "No closed alerts" : "All good ✔ — no open alerts"}</div>}
          </div>
        </div>
      )}

      {tab === "chat" && (
        <div className="card">
          <div className="card-head"><div><div className="card-title">AI Business Advisor</div><div className="card-sub">Advice based on your restaurant&apos;s last 30 days of data</div></div></div>
          <div className="flex gap8 wrap mb12">{QUICK.map((x) => <button key={x} className="chip" onClick={() => void ask(x)}>{x}</button>)}</div>
          <div className="chat inner" style={{ minHeight: 260, maxHeight: 420, overflowY: "auto" }}>
            {!chat.length && <div className="small muted">Ask any business question…</div>}
            {chat.map((c, i) => <div key={i} className={`bubble ${c.me ? "me" : ""}`} style={{ whiteSpace: "pre-wrap" }}>{c.text}{c.source && <div className="tiny muted mt4">{c.source === "llm" ? "AI (LLM)" : c.source === "rules" ? "Rule-based" : "Offline"}</div>}</div>)}
            {busy && <div className="bubble muted">is thinking…</div>}
          </div>
          <div className="flex gap8 mt8"><Input value={q} onChange={setQ} placeholder="Type your question..." onKeyDown={(e) => e.key === "Enter" && void ask(q)} /><Button icon="send" disabled={busy} onClick={() => void ask(q)}>Ask</Button></div>
        </div>
      )}

      {tab === "forecast" && (
        <div className="card">
          <div className="card-head"><div><div className="card-title">Orders forecast for the next 7 days</div><div className="card-sub">Average of the same weekday over the last 4 weeks — this is only an estimate, not a guarantee</div></div></div>
          <BarChart labels={forecast.map((f) => f.label)} values={forecast.map((f) => f.value)} format={(n) => String(Math.round(n * 10) / 10)} />
          <div className="small muted mt8">On days with higher expected orders, prepare stock and staff in advance.</div>
        </div>
      )}

      <Modal open={!!reviewing} onClose={() => setReviewing(null)} title={`Alert: ${reviewing?.status}`} size="sm"
        footer={<><Button variant="ghost" onClick={() => setReviewing(null)}>Cancel</Button><Button onClick={saveReview}>Save</Button></>}>
        <div className="flex col gap12">
          <div className="small"><b>{reviewing?.alert.title}</b><div className="muted">{reviewing?.alert.evidence}</div></div>
          <Field label={reviewing && ["resolved", "dismissed"].includes(reviewing.status) ? "Reason (required)" : "Note (optional)"} error={reasonErr}><Textarea value={reason} onChange={(x) => { setReason(x); setReasonErr(""); }} /></Field>
        </div>
      </Modal>
    </Guard>
  );
}
