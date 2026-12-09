"use client";
import { useState } from "react";
import { useStore } from "../_lib/store";
import { Badge, Button, Dropdown, Icon, PageHeader, Select, StatCard, useConfirm, useToast } from "../_components/ui";
import FormModal from "../_components/data/FormModal";
import DataTable from "../_components/data/DataTable";
import { RestaurantCell, opts } from "../_components/data/helpers";
import { FEATURES } from "../_lib/features";
import { money } from "../_lib/utils";
import type { Plan, Restaurant } from "../_lib/types";

export default function SubscriptionsPage() {
  const { db, add, update, remove } = useStore();
  const toast = useToast();
  const confirm = useConfirm();
  const [edit, setEdit] = useState<Plan | null>(null);
  const [creating, setCreating] = useState(false);
  const sym = db.settings.currencySymbol;
  const monthly = (p?: Plan) => (p ? (p.period === "yearly" ? p.price / 12 : p.price) : 0);
  const mrr = db.restaurants.filter((r) => r.status !== "suspended").reduce((s, r) => s + monthly(db.plans.find((p) => p.id === r.planId)), 0);

  const fields = [
    { name: "name", label: "Plan naam", required: true },
    { name: "price", label: `Price (${sym})`, type: "number" as const, required: true },
    { name: "period", label: "Billing period", type: "select" as const, options: opts(["free", "monthly", "yearly"]) },
    { name: "maxTables", label: "Max tables", type: "number" as const },
    { name: "maxStaff", label: "Max staff", type: "number" as const },
    { name: "description", label: "Description", type: "textarea" as const },
    { name: "features", label: "Included features", type: "multiselect" as const, options: FEATURES.map((f) => ({ value: f.key, label: f.label })) },
    { name: "popular", label: "Popular badge", type: "toggle" as const },
    { name: "active", label: "Active (naye restaurants ko dikhe)", type: "toggle" as const },
  ];

  return (
    <>
      <PageHeader title="Subscriptions & Plans" subtitle="Plans banayein, features set karein aur restaurants ke plans manage karein"
        actions={<Button icon="plus" onClick={() => setCreating(true)}>Naya Plan</Button>} />
      <div className="grid g4">
        <StatCard label="MRR (monthly)" value={money(mrr, sym)} icon="cash" />
        <StatCard label="ARR (yearly)" value={money(mrr * 12, sym)} icon="chart" />
        <StatCard label="Paid restaurants" value={db.restaurants.filter((r) => monthly(db.plans.find((p) => p.id === r.planId)) > 0).length} icon="store" />
        <StatCard label="Free / collaboration" value={db.restaurants.filter((r) => !monthly(db.plans.find((p) => p.id === r.planId))).length} icon="fileSign" />
      </div>
      <div className="grid g4">
        {db.plans.map((p) => {
          const n = db.restaurants.filter((r) => r.planId === p.id).length;
          return (
            <div key={p.id} className="card" style={p.popular ? { borderColor: "var(--primary-200)", borderWidth: 2 } : undefined}>
              <div className="flex between center">
                <div className="flex gap8 center"><b>{p.name}</b>{p.popular && <Badge tone="orange">Popular</Badge>}{!p.active && <Badge tone="gray">Inactive</Badge>}</div>
                <Dropdown trigger={<button className="act"><Icon name="more" /></button>} items={[
                  { label: "Edit", icon: "edit", onClick: () => setEdit(p) },
                  { label: p.active ? "Deactivate" : "Activate", icon: "power", onClick: () => update("plans", p.id, { active: !p.active }) },
                  { label: "Delete", icon: "trash", danger: true, onClick: async () => {
                    if (n) return toast(`${n} restaurants is plan pe hain — pehle change karein`, "error");
                    if (await confirm({ title: "Plan delete?", message: `"${p.name}" delete ho jayega.` })) { remove("plans", p.id, { action: "Plan delete", target: p.name, module: "Subscriptions" }); toast("Delete", "info"); }
                  } },
                ]} />
              </div>
              <div className="big mt8">{p.price ? money(p.price, sym) : "Free"}</div>
              <div className="tiny muted">{p.period === "free" ? "collaboration" : `per ${p.period === "monthly" ? "month" : "year"}`}</div>
              <p className="small muted mt8">{p.description}</p>
              <div className="divider" />
              <div className="small flex between"><span>Features</span><b>{p.features.length}/{FEATURES.length}</b></div>
              <div className="small flex between mt4"><span>Tables / Staff</span><b>{p.maxTables} / {p.maxStaff}</b></div>
              <div className="small flex between mt4"><span>Restaurants</span><b>{n}</b></div>
              <Button block variant="outline" size="sm" className="mt12" onClick={() => setEdit(p)}>Edit plan</Button>
            </div>
          );
        })}
      </div>
      <div className="card">
        <div className="card-head"><div className="card-title">Restaurant Subscriptions</div></div>
        <DataTable rows={db.restaurants} searchKeys={["name", "owner"]} exportName="subscriptions"
          filters={[{ key: "planId", label: "Plan", options: db.plans.map((p) => ({ value: p.id, label: p.name })) }]}
          columns={[
            { key: "name", label: "Restaurant", render: (r: Restaurant) => <RestaurantCell id={r.id} /> },
            { key: "status", label: "Status", render: (r: Restaurant) => <Badge status={r.status} /> },
            { key: "planId", label: "Plan", render: (r: Restaurant) => (
              <div style={{ width: 180 }} onClick={(e) => e.stopPropagation()}>
                <Select className="sm" value={r.planId} onChange={(v) => { update("restaurants", r.id, { planId: v }, { action: "Plan change", target: r.name, module: "Subscriptions" }); toast("Plan change ho gaya"); }} options={db.plans.map((p) => ({ value: p.id, label: p.name }))} />
              </div>) },
            { key: "mrr", label: "Monthly value", value: (r: Restaurant) => monthly(db.plans.find((p) => p.id === r.planId)), render: (r: Restaurant) => money(monthly(db.plans.find((p) => p.id === r.planId)), sym) },
            { key: "unpaid", label: "Unpaid invoices", render: (r: Restaurant) => { const n = db.invoices.filter((i) => i.restaurantId === r.id && i.status !== "paid" && i.status !== "cancelled").length; return n ? <Badge status="overdue">{n} unpaid</Badge> : <Badge status="paid">Clear</Badge>; } },
          ]} />
      </div>
      <FormModal open={creating || !!edit} onClose={() => { setCreating(false); setEdit(null); }} title={edit ? "Plan edit" : "Naya plan"} size="lg"
        initial={edit ?? { name: "", price: 0, period: "monthly", description: "", features: [], maxTables: 20, maxStaff: 10, popular: false, active: true }}
        fields={fields}
        onSubmit={(v) => {
          if (edit) update("plans", edit.id, v as Partial<Plan>, { action: "Plan update", target: String(v.name), module: "Subscriptions" });
          else add("plans", v as Omit<Plan, "id">, { action: "Plan banaya", target: String(v.name), module: "Subscriptions" });
          toast("Plan save ho gaya"); setCreating(false); setEdit(null);
        }} />
    </>
  );
}
