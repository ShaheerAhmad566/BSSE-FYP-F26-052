"use client";
import { useStore } from "../../../_lib/store";
import { useCurrentRestaurant } from "../_hooks";
import { Badge, StatCard, Toggle } from "../../../_components/ui";
import CrudPage from "../../../_components/data/CrudPage";
import { fmtDate, money, todayISO } from "../../../_lib/utils";
import type { Discount } from "../../../_lib/types";

export default function DiscountsTab() {
  const { db, update } = useStore();
  const { r } = useCurrentRestaurant();
  const list = db.discounts.filter((x) => x.restaurantId === r.id);
  const sym = db.settings.currencySymbol;
  const cats = db.categories.filter((c) => c.restaurantId === r.id).map((c) => ({ value: c.name, label: c.name }));
  const expired = (d: Discount) => d.endDate && d.endDate < todayISO();
  return (
    <>
      <div className="grid g3">
        <StatCard label="Total Offers" value={list.length} icon="tag" />
        <StatCard label="Active" value={list.filter((d) => d.active && !expired(d)).length} icon="checkCircle" />
        <StatCard label="Expired" value={list.filter(expired).length} icon="clock" />
      </div>
      <CrudPage collection="discounts" itemName="Discount" module="Discounts" titleKey="name" scope={{ restaurantId: r.id }}
        defaults={{ restaurantId: r.id, name: "", code: "", type: "percent", value: 10, minOrder: 0, appliesTo: "All items", startDate: todayISO(), endDate: todayISO(30), active: true }}
        beforeSave={(v) => ({ ...v, code: String(v.code || "").toUpperCase().replace(/\s/g, "") })}
        searchKeys={["name", "code"]}
        columns={[
          { key: "name", label: "Offer", render: (d: Discount) => <div><div className="semi">{d.name}</div><code className="tiny">{d.code}</code></div> },
          { key: "value", label: "Discount", render: (d: Discount) => <b>{d.type === "percent" ? `${d.value}%` : money(d.value, sym)}</b> },
          { key: "minOrder", label: "Min order", render: (d: Discount) => (d.minOrder ? money(d.minOrder, sym) : "—") },
          { key: "appliesTo", label: "Applies to" },
          { key: "endDate", label: "Validity", render: (d: Discount) => <span className="small">{fmtDate(d.startDate)} → {fmtDate(d.endDate)}</span> },
          { key: "status", label: "Status", render: (d: Discount) => (expired(d) ? <Badge status="expired" /> : <Badge status={d.active ? "active" : "inactive"} />) },
          { key: "active", label: "On", render: (d: Discount) => <Toggle small checked={d.active} onChange={(v) => update("discounts", d.id, { active: v })} /> },
        ]}
        fields={[
          { name: "name", label: "Offer name", required: true },
          { name: "code", label: "Promo code", placeholder: "FAMILY15" },
          { name: "type", label: "Type", type: "select", options: [{ value: "percent", label: "Percentage (%)" }, { value: "fixed", label: `Fixed (${sym})` }] },
          { name: "value", label: "Value", type: "number", required: true, min: 1, validate: (x: number, all: Record<string, unknown>) => (all.type === "percent" && x > 100 ? "Percentage cannot be more than 100" : "") },
          { name: "minOrder", label: "Minimum order", type: "number" },
          { name: "appliesTo", label: "Applies to", type: "select", options: () => [{ value: "All items", label: "All items" }, ...cats] },
          { name: "startDate", label: "Start date", type: "date" },
          { name: "endDate", label: "End date", type: "date" },
          { name: "active", label: "Active", type: "toggle" },
        ]} />
    </>
  );
}
