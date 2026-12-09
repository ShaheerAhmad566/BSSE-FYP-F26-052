"use client";
import { useStore } from "../../../_lib/store";
import { useCurrentRestaurant } from "../_hooks";
import { Badge, Button, useToast } from "../../../_components/ui";
import InvoicesModule from "../../../_components/modules/InvoicesModule";
import { FEATURES } from "../../../_lib/features";
import { cx, money, todayISO, uid } from "../../../_lib/utils";

export default function SubscriptionTab() {
  const { db, update, add } = useStore();
  const { r } = useCurrentRestaurant();
  const toast = useToast();
  const sym = db.settings.currencySymbol;
  const current = db.plans.find((p) => p.id === r.planId);
  const tables = db.tables.filter((t) => t.restaurantId === r.id).length;
  const staff = db.staff.filter((s) => s.restaurantId === r.id).length;

  const change = (planId: string) => {
    const p = db.plans.find((x) => x.id === planId);
    if (!p) return;
    update("restaurants", r.id, { planId }, { action: `Plan change: ${p.name}`, target: r.name, module: "Subscriptions" });
    toast(`Plan: ${p.name}`);
  };
  const generate = () => {
    if (!current || !current.price) return toast("Free plan ki invoice nahi banti", "error");
    add("invoices", { id: uid("inv"), number: `DF-INV-${100 + db.invoices.length + 1}`, restaurantId: r.id, planId: current.id, amount: current.price, issueDate: todayISO(), dueDate: todayISO(10), status: "unpaid", notes: "" }, { action: "Invoice banayi", target: r.name, module: "Billing" });
    toast("Invoice ban gayi");
  };

  return (
    <>
      <div className="grid g3">
        <div className="card">
          <div className="card-head"><div className="card-title">Current Plan</div><Badge status="active" /></div>
          <div className="h2">{current?.name}</div>
          <div className="big text-primary mt4">{current?.price ? money(current.price, sym) : "Free"}<span className="small muted"> {current?.period !== "free" && `/${current?.period === "monthly" ? "month" : "year"}`}</span></div>
          <div className="small muted mt8">{current?.description}</div>
          <div className="divider" />
          <div className="small flex between"><span>Tables</span><b>{tables} / {current?.maxTables}</b></div>
          <div className="small flex between mt4"><span>Staff</span><b>{staff} / {current?.maxStaff}</b></div>
          <div className="small flex between mt4"><span>Features</span><b>{current?.features.length} / {FEATURES.length}</b></div>
          <Button block className="mt16" icon="receipt" onClick={generate}>Invoice generate karein</Button>
        </div>
        <div className="card span2">
          <div className="card-head"><div className="card-title">Plan Change</div></div>
          <div className="grid g2">
            {db.plans.filter((p) => p.active).map((p) => (
              <div key={p.id} className={cx("inner")} style={{ borderColor: p.id === r.planId ? "var(--primary)" : undefined, borderWidth: p.id === r.planId ? 2 : 1 }}>
                <div className="flex between center"><b>{p.name}</b>{p.popular && <Badge tone="orange">Popular</Badge>}</div>
                <div className="h3 mt4">{p.price ? money(p.price, sym) : "Free"} <span className="tiny muted">{p.period !== "free" && `/${p.period}`}</span></div>
                <div className="tiny muted mt4">{p.features.length} features • {p.maxTables} tables • {p.maxStaff} staff</div>
                <Button size="sm" className="mt8" variant={p.id === r.planId ? "ghost" : "outline"} disabled={p.id === r.planId} onClick={() => change(p.id)}>{p.id === r.planId ? "Current" : "Switch"}</Button>
              </div>
            ))}
          </div>
        </div>
      </div>
      <InvoicesModule restaurantId={r.id} />
    </>
  );
}
