"use client";
import { useStore } from "../../_lib/store";
import { Badge, Button, StatCard, useToast } from "../ui";
import CrudPage from "../data/CrudPage";
import { RestaurantCell, restaurantOptions } from "../data/helpers";
import { fmtDate, money, todayISO } from "../../_lib/utils";
import type { StockItem } from "../../_lib/types";

export function stockState(s: StockItem): { label: string; tone: string } {
  const today = todayISO();
  if (s.expiry && s.expiry < today) return { label: "Expired", tone: "red" };
  if (s.quantity <= 0) return { label: "Out of stock", tone: "red" };
  if (s.quantity <= s.minLevel) return { label: "Low stock", tone: "orange" };
  if (s.expiry && s.expiry <= todayISO(5)) return { label: "Near expiry", tone: "orange" };
  return { label: "In stock", tone: "green" };
}

export default function StockModule({ restaurantId, title }: { restaurantId?: string; title?: string }) {
  const { db, update } = useStore();
  const toast = useToast();
  const sym = db.settings.currencySymbol;
  const rows = restaurantId ? db.stock.filter((x) => x.restaurantId === restaurantId) : db.stock;
  const adjust = (s: StockItem, delta: number) => { update("stock", s.id, { quantity: Math.max(0, s.quantity + delta) }, { action: `Stock ${delta > 0 ? "in" : "out"} ${Math.abs(delta)}`, target: s.name, module: "Stock" }); toast(`${s.name}: ${delta > 0 ? "+" : ""}${delta} ${s.unit}`); };
  return (
    <CrudPage collection="stock" itemName="Stock Item" module="Stock" titleKey="name" scope={restaurantId ? { restaurantId } : undefined}
      title={title} subtitle={title ? "Inventory, expiry and waste across all restaurants" : undefined}
      defaults={{ restaurantId: restaurantId ?? db.restaurants[0]?.id ?? "", name: "", unit: "kg", quantity: 0, minLevel: 5, costPerUnit: 0, expiry: todayISO(30), supplier: "", wasted: 0 }}
      stats={() => (
        <div className="grid g4">
          <StatCard label="Stock value" value={money(rows.reduce((s, x) => s + x.quantity * x.costPerUnit, 0), sym)} icon="box" />
          <StatCard label="Low / out of stock" value={rows.filter((x) => x.quantity <= x.minLevel).length} icon="alert" />
          <StatCard label="Expired / near expiry" value={rows.filter((x) => x.expiry && x.expiry <= todayISO(5)).length} icon="clock" />
          <StatCard label="Waste value" value={money(rows.reduce((s, x) => s + x.wasted * x.costPerUnit, 0), sym)} icon="trash" />
        </div>
      )}
      searchKeys={["name", "supplier"]}
      filters={[
        ...(restaurantId ? [] : [{ key: "restaurantId", label: "Restaurant", options: restaurantOptions(db) }]),
        { key: "state", label: "Status", options: ["In stock", "Low stock", "Out of stock", "Near expiry", "Expired"].map((x) => ({ value: x, label: x })), value: (s: StockItem) => stockState(s).label },
      ]}
      columns={[
        { key: "name", label: "Item", render: (s: StockItem) => <div><div className="semi">{s.name}</div><div className="tiny muted">{s.supplier}</div></div> },
        ...(restaurantId ? [] : [{ key: "restaurantId", label: "Restaurant", render: (s: StockItem) => <RestaurantCell id={s.restaurantId} /> }]),
        { key: "quantity", label: "Quantity", render: (s: StockItem) => <b>{s.quantity} {s.unit}</b> },
        { key: "minLevel", label: "Min level", render: (s: StockItem) => `${s.minLevel} ${s.unit}` },
        { key: "costPerUnit", label: "Cost/unit", render: (s: StockItem) => money(s.costPerUnit, sym) },
        { key: "expiry", label: "Expiry", render: (s: StockItem) => fmtDate(s.expiry) },
        { key: "wasted", label: "Waste", render: (s: StockItem) => `${s.wasted} ${s.unit}` },
        { key: "state", label: "Status", value: (s: StockItem) => stockState(s).label, render: (s: StockItem) => { const st = stockState(s); return <Badge tone={st.tone}>{st.label}</Badge>; } },
      ]}
      extraActions={(s: StockItem) => (<>
        <Button size="xs" variant="soft" onClick={() => adjust(s, 10)}>+10</Button>
        <Button size="xs" variant="ghost" onClick={() => adjust(s, -1)}>-1</Button>
      </>)}
      fields={[
        ...(restaurantId ? [] : [{ name: "restaurantId", label: "Restaurant", type: "select" as const, required: true, options: restaurantOptions }]),
        { name: "name", label: "Item name", required: true },
        { name: "unit", label: "Unit", type: "select", options: ["kg", "g", "litre", "pcs", "packet", "dozen"].map((u) => ({ value: u, label: u })) },
        { name: "quantity", label: "Quantity", type: "number" },
        { name: "minLevel", label: "Min level (alert)", type: "number" },
        { name: "costPerUnit", label: `Cost per unit (${sym})`, type: "number" },
        { name: "expiry", label: "Expiry date", type: "date" },
        { name: "supplier", label: "Supplier" },
        { name: "wasted", label: "Waste (this month)", type: "number" },
      ]} />
  );
}
