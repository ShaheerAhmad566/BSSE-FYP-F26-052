"use client";
import { useStore } from "@/app/_lib/store";
import { Badge, Button, StatCard, useToast } from "@/app/_components/ui";
import { FEATURES, FEATURE_GROUPS } from "@/app/_lib/features";
import { fmtDate, money, uid } from "@/app/_lib/utils";
import { useRA } from "../../_components/context";
import Guard from "../../_components/Guard";

// Owner apna plan, features aur invoices dekhe (badal sirf DineFlow sakta hai)
export default function PlanPage() {
  const { db, add } = useStore();
  const { restaurant: r } = useRA();
  const toast = useToast();
  const sym = db.settings.currencySymbol;
  const plan = db.plans.find((p) => p.id === r.planId);
  const invoices = db.invoices.filter((i) => i.restaurantId === r.id);
  const agreement = db.agreements.find((a) => a.restaurantId === r.id);
  const asked = (label: string) => db.tickets.some((t) => t.restaurantId === r.id && t.subject.includes(label) && t.status !== "closed");
  const request = (subject: string, message: string) => {
    add("tickets", { id: uid("tk"), number: `TK-${1001 + db.tickets.length}`, restaurantId: r.id, subject, category: "Feature request", priority: "medium", status: "open", assignee: "", createdAt: new Date().toISOString(), message, replies: [] },
      { action: "Sent request", target: `${r.name} / ${subject}`, module: "Restaurant Panel" });
    toast("Request sent to the DineFlow team");
  };
  return (
    <Guard perm="editSettings">
      <div className="grid g4">
        <StatCard label="Plan" value={<span style={{ fontSize: 20 }}>{plan?.name}</span>} icon="layers" />
        <StatCard label="Features on" value={`${FEATURES.filter((f) => r.features[f.key]).length}/${FEATURES.length}`} icon="toggle" />
        <StatCard label="Unpaid invoices" value={invoices.filter((i) => i.status === "unpaid" || i.status === "overdue").length} icon="receipt" />
        <StatCard label="Agreement" value={<span style={{ fontSize: 18, textTransform: "capitalize" }}>{agreement?.status ?? "—"}</span>} icon="fileSign" />
      </div>
      <div className="card">
        <div className="card-head">
          <div><div className="card-title">{plan?.name} plan — {plan?.price ? money(plan.price, sym) + "/" + plan.period : "Free"}</div><div className="card-sub">{plan?.description} • {plan?.maxTables} tables • {plan?.maxStaff} staff</div></div>
          <Button variant="outline" icon="rocket" disabled={asked("Plan upgrade")} onClick={() => request("Plan upgrade request", `${r.name} wants to upgrade the plan.`)}>{asked("Plan upgrade") ? "Request already sent" : "Upgrade request"}</Button>
        </div>
        {FEATURE_GROUPS.map((g) => (
          <div key={g} className="mb12">
            <div className="label mb8">{g}</div>
            <div className="grid g3" style={{ gap: 8 }}>
              {FEATURES.filter((f) => f.group === g).map((f) => (
                <div key={f.key} className="toggle-row">
                  <div><div className="small semi">{f.label}</div><div className="tiny muted">{f.description}</div></div>
                  {r.features[f.key] ? <Badge status="active">On</Badge> : (
                    <Button size="xs" variant="ghost" disabled={asked(f.label)} onClick={() => request(`Feature request: ${f.label}`, `${r.name} needs "${f.label}".`)}>{asked(f.label) ? "Requested" : "Request"}</Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="card">
        <div className="card-head"><div className="card-title">Invoices</div></div>
        <div className="table-wrap"><table className="tbl">
          <thead><tr><th>Invoice</th><th>Amount</th><th>Issued</th><th>Due</th><th>Status</th></tr></thead>
          <tbody>
            {invoices.map((i) => <tr key={i.id}><td className="semi">{i.number}</td><td>{money(i.amount, sym)}</td><td>{fmtDate(i.issueDate)}</td><td>{fmtDate(i.dueDate)}</td><td><Badge status={i.status} /></td></tr>)}
            {!invoices.length && <tr><td colSpan={5} className="muted" style={{ textAlign: "center", padding: 20 }}>No invoices (free / collaboration plan)</td></tr>}
          </tbody>
        </table></div>
      </div>
    </Guard>
  );
}
