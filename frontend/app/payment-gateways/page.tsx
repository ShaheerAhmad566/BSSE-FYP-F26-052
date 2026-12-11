"use client";
import { useState } from "react";
import { useStore } from "../_lib/store";
import { Badge, Button, Icon, PageHeader, StatCard, Toggle, useToast } from "../_components/ui";
import FormModal from "../_components/data/FormModal";
import DataTable from "../_components/data/DataTable";
import { RestaurantCell, opts, restaurantOptions } from "../_components/data/helpers";
import { fmtDateTime, money } from "../_lib/utils";
import type { Gateway, Transaction } from "../_lib/types";

export default function PaymentGatewaysPage() {
  const { db, add, update } = useStore();
  const toast = useToast();
  const [edit, setEdit] = useState<Gateway | null>(null);
  const [creating, setCreating] = useState(false);
  const sym = db.settings.currencySymbol;
  const ok = db.transactions.filter((t) => t.status === "success");
  const volume = ok.reduce((s, t) => s + t.amount, 0);
  const commission = ok.reduce((s, t) => s + (t.amount * (db.gateways.find((g) => g.id === t.gatewayId)?.commission ?? 0)) / 100, 0);
  return (
    <>
      <PageHeader title="Payment Gateways" subtitle="Card, JazzCash, EasyPaisa and cash — platform-wide payment setup"
        actions={<Button icon="plus" onClick={() => setCreating(true)}>Gateway add</Button>} />
      <div className="grid g4">
        <StatCard label="Online volume" value={money(volume, sym)} icon="card" />
        <StatCard label="Transactions" value={db.transactions.length} icon="receipt" />
        <StatCard label="Failed" value={db.transactions.filter((t) => t.status === "failed").length} icon="alert" />
        <StatCard label="Gateway fees" value={money(commission, sym)} icon="percent" />
      </div>
      <div className="grid g5">
        {db.gateways.map((g) => (
          <div key={g.id} className="card">
            <div className="flex between center"><span className="stat-icon"><Icon name={g.type.includes("Wallet") ? "wallet" : g.type === "Manual" ? "cash" : "card"} /></span><Toggle checked={g.enabled} onChange={(v) => { update("gateways", g.id, { enabled: v }, { action: `${g.name} ${v ? "enable" : "disable"}`, target: g.name, module: "Payments" }); toast(`${g.name} ${v ? "ON" : "OFF"}`, "info"); }} /></div>
            <div className="semi mt12">{g.name}</div>
            <div className="tiny muted">{g.type}</div>
            <div className="flex gap8 mt8 wrap"><Badge status={g.enabled ? "enabled" : "disabled"} /><Badge tone={g.mode === "live" ? "green" : "orange"}>{g.mode} mode</Badge></div>
            <div className="small mt8">Fee: <b>{g.commission}%</b></div>
            <Button block size="sm" variant="ghost" className="mt12" icon="settings" onClick={() => setEdit(g)}>Configure</Button>
          </div>
        ))}
      </div>
      <div className="card">
        <div className="card-head"><div className="card-title">Transactions</div></div>
        <DataTable rows={db.transactions} searchKeys={["reference"]} exportName="transactions"
          filters={[{ key: "status", label: "Status", options: opts(["success", "failed", "refunded"]) }, { key: "gatewayId", label: "Gateway", options: db.gateways.map((g) => ({ value: g.id, label: g.name })) }, { key: "restaurantId", label: "Restaurant", options: restaurantOptions(db) }]}
          columns={[
            { key: "reference", label: "Reference", render: (t: Transaction) => <code>{t.reference}</code> },
            { key: "restaurantId", label: "Restaurant", render: (t: Transaction) => <RestaurantCell id={t.restaurantId} /> },
            { key: "gatewayId", label: "Gateway", render: (t: Transaction) => db.gateways.find((g) => g.id === t.gatewayId)?.name ?? "—" },
            { key: "amount", label: "Amount", render: (t: Transaction) => <b>{money(t.amount, sym)}</b> },
            { key: "createdAt", label: "Time", render: (t: Transaction) => <span className="small muted">{fmtDateTime(t.createdAt)}</span> },
            { key: "status", label: "Status", render: (t: Transaction) => <Badge status={t.status} /> },
          ]}
          actions={(t: Transaction) => t.status === "success" ? <Button size="xs" variant="ghost" onClick={() => { update("transactions", t.id, { status: "refunded" }, { action: "Refund", target: t.reference, module: "Payments" }); toast("Refund completed", "info"); }}>Refund</Button> : null} />
      </div>
      <FormModal open={creating || !!edit} onClose={() => { setCreating(false); setEdit(null); }} title={edit ? `${edit.name} configure` : "New gateway"}
        initial={edit ?? { name: "", type: "Card", enabled: false, mode: "test", merchantId: "", apiKey: "", commission: 2 }}
        fields={[
          { name: "name", label: "Name", required: true },
          { name: "type", label: "Type", type: "select", options: ["Card", "Mobile Wallet", "Card (POS machine)", "Bank Transfer", "Manual"].map((x) => ({ value: x, label: x })) },
          { name: "mode", label: "Mode", type: "select", options: opts(["test", "live"]) },
          { name: "commission", label: "Fee (%)", type: "number", min: 0, max: 100 },
          { name: "merchantId", label: "Merchant ID" },
          { name: "apiKey", label: "API key / secret", type: "password" },
          { name: "enabled", label: "Enabled", type: "toggle" },
        ]}
        onSubmit={(v) => {
          if (edit) update("gateways", edit.id, v as Partial<Gateway>, { action: "Gateway configure", target: String(v.name), module: "Payments" });
          else add("gateways", v as Omit<Gateway, "id">, { action: "Gateway add", target: String(v.name), module: "Payments" });
          toast("Gateway save"); setCreating(false); setEdit(null);
        }} />
    </>
  );
}
