"use client";
import { useStore } from "../../_lib/store";
import { Badge, Icon, Select, StatCard, Tabs, Avatar, useToast } from "../ui";
import CrudPage from "../data/CrudPage";
import { RestaurantCell, opts, restaurantOptions } from "../data/helpers";
import { fmtDateTime, money } from "../../_lib/utils";
import type { Delivery, Rider } from "../../_lib/types";
import { useState } from "react";

const PIN_POS = [[18, 30], [42, 55], [65, 28], [80, 62], [30, 75], [55, 40], [72, 80], [12, 58]];

export default function DeliveryModule({ restaurantId }: { restaurantId?: string }) {
  const { db, update } = useStore();
  const toast = useToast();
  const [tab, setTab] = useState<"deliveries" | "riders">("deliveries");
  const sym = db.settings.currencySymbol;
  const riders = restaurantId ? db.riders.filter((r) => r.restaurantId === restaurantId) : db.riders;
  const deliveries = restaurantId ? db.deliveries.filter((d) => d.restaurantId === restaurantId) : db.deliveries;
  const live = deliveries.filter((d) => ["assigned", "picked", "on-the-way"].includes(d.status));
  const riderName = (id: string) => db.riders.find((r) => r.id === id)?.name ?? "—";
  const rOpts = (rid?: string) => db.riders.filter((r) => !rid || r.restaurantId === rid).map((r) => ({ value: r.id, label: r.name }));

  return (
    <>
      <div className="grid g4">
        <StatCard label="Live deliveries" value={live.length} icon="truck" />
        <StatCard label="Delivered" value={deliveries.filter((d) => d.status === "delivered").length} icon="checkCircle" />
        <StatCard label="Riders available" value={`${riders.filter((r) => r.status === "available").length} / ${riders.length}`} icon="bike" />
        <StatCard label="Avg ETA" value={`${Math.round(deliveries.reduce((s, d) => s + d.eta, 0) / (deliveries.length || 1))} min`} icon="clock" />
      </div>
      <div className="grid g3">
        <div className="card span2">
          <div className="card-head"><div><div className="card-title">Live Tracking Map</div><div className="card-sub">Live rider locations (real map once the Maps API is connected)</div></div><Badge status="live-mode">Live</Badge></div>
          <div className="map">
            {live.map((d, i) => (
              <div key={d.id} className="pin" style={{ left: `${PIN_POS[i % PIN_POS.length][0]}%`, top: `${PIN_POS[i % PIN_POS.length][1]}%` }}>
                <div className="p" style={{ background: "var(--primary)" }}><Icon name="bike" size={14} /></div>
                <span>{riderName(d.riderId)} • {d.eta}m</span>
              </div>
            ))}
            <div className="pin" style={{ left: "50%", top: "50%" }}><div className="p" style={{ background: "#1f1a18" }}><Icon name="store" size={14} /></div><span>Restaurant</span></div>
          </div>
        </div>
        <div className="card">
          <div className="card-head"><div className="card-title">Live Orders</div></div>
          <div className="list">
            {live.map((d) => (
              <div key={d.id} className="list-item">
                <div className="grow"><div className="small semi">{d.orderNumber} • {d.customer}</div><div className="tiny muted">{riderName(d.riderId)} • {d.address}</div></div>
                <Badge status={d.status} />
              </div>
            ))}
            {!live.length && <span className="muted small">No live deliveries right now</span>}
          </div>
        </div>
      </div>
      <Tabs value={tab} onChange={setTab} items={[{ value: "deliveries", label: "Deliveries", icon: "truck", count: deliveries.length }, { value: "riders", label: "Riders", icon: "bike", count: riders.length }]} />
      {tab === "deliveries" ? (
        <CrudPage key="d" collection="deliveries" itemName="Delivery" module="Delivery" titleKey="orderNumber" scope={restaurantId ? { restaurantId } : undefined}
          defaults={{ restaurantId: restaurantId ?? db.restaurants[0]?.id ?? "", orderNumber: "", riderId: "", customer: "", address: "", status: "assigned", eta: 25, amount: 0, createdAt: new Date().toISOString() }}
          searchKeys={["orderNumber", "customer", "address"]}
          filters={[{ key: "status", label: "Status", options: opts(["assigned", "picked", "on-the-way", "delivered", "failed"]) }, ...(restaurantId ? [] : [{ key: "restaurantId", label: "Restaurant", options: restaurantOptions(db) }])]}
          columns={[
            { key: "orderNumber", label: "Order", render: (d: Delivery) => <div><div className="semi">{d.orderNumber}</div><div className="tiny muted">{fmtDateTime(d.createdAt)}</div></div> },
            ...(restaurantId ? [] : [{ key: "restaurantId", label: "Restaurant", render: (d: Delivery) => <RestaurantCell id={d.restaurantId} /> }]),
            { key: "customer", label: "Customer", render: (d: Delivery) => <div><div className="small semi">{d.customer}</div><div className="tiny muted">{d.address}</div></div> },
            { key: "riderId", label: "Rider", render: (d: Delivery) => <Select className="sm" value={d.riderId} onChange={(v) => { update("deliveries", d.id, { riderId: v }); toast("Rider assigned"); }} options={rOpts(d.restaurantId)} placeholder="Assign..." /> },
            { key: "amount", label: "Amount", render: (d: Delivery) => money(d.amount, sym) },
            { key: "status", label: "Status", render: (d: Delivery) => <Select className="sm" value={d.status} onChange={(v) => { update("deliveries", d.id, { status: v as Delivery["status"] }, { action: `Delivery ${v}`, target: d.orderNumber, module: "Delivery" }); toast(`Status: ${v}`); }} options={opts(["assigned", "picked", "on-the-way", "delivered", "failed"])} /> },
          ]}
          fields={[
            ...(restaurantId ? [] : [{ name: "restaurantId", label: "Restaurant", type: "select" as const, required: true, options: restaurantOptions }]),
            { name: "orderNumber", label: "Order number", required: true },
            { name: "riderId", label: "Rider", type: "select", options: (d, v) => d.riders.filter((r) => r.restaurantId === (restaurantId ?? v.restaurantId)).map((r) => ({ value: r.id, label: r.name })) },
            { name: "customer", label: "Customer", required: true },
            { name: "address", label: "Address", full: true },
            { name: "amount", label: `Amount (${sym})`, type: "number" },
            { name: "eta", label: "ETA (min)", type: "number", min: 1, max: 240 },
            { name: "status", label: "Status", type: "select", options: opts(["assigned", "picked", "on-the-way", "delivered", "failed"]) },
          ]} />
      ) : (
        <CrudPage key="r" collection="riders" itemName="Rider" module="Delivery" titleKey="name" scope={restaurantId ? { restaurantId } : undefined}
          defaults={{ restaurantId: restaurantId ?? db.restaurants[0]?.id ?? "", name: "", phone: "", vehicle: "Bike", plate: "", status: "available", deliveries: 0, rating: 5 }}
          searchKeys={["name", "phone", "plate"]}
          filters={[{ key: "status", label: "Status", options: opts(["available", "on-delivery", "offline"]) }, ...(restaurantId ? [] : [{ key: "restaurantId", label: "Restaurant", options: restaurantOptions(db) }])]}
          columns={[
            { key: "name", label: "Rider", render: (r: Rider) => <div className="flex center gap8"><Avatar name={r.name} size="sm" online={r.status !== "offline"} /><div><div className="semi">{r.name}</div><div className="tiny muted">{r.phone}</div></div></div> },
            ...(restaurantId ? [] : [{ key: "restaurantId", label: "Restaurant", render: (r: Rider) => <RestaurantCell id={r.restaurantId} /> }]),
            { key: "vehicle", label: "Vehicle", render: (r: Rider) => <div className="small">{r.vehicle}<div className="tiny muted">{r.plate}</div></div> },
            { key: "deliveries", label: "Deliveries" },
            { key: "rating", label: "Rating", render: (r: Rider) => <span>⭐ {r.rating}</span> },
            { key: "status", label: "Status", render: (r: Rider) => <Badge status={r.status} /> },
          ]}
          fields={[
            ...(restaurantId ? [] : [{ name: "restaurantId", label: "Restaurant", type: "select" as const, required: true, options: restaurantOptions }]),
            { name: "name", label: "Name", required: true },
            { name: "phone", label: "Phone", type: "tel", required: true },
            { name: "vehicle", label: "Vehicle" },
            { name: "plate", label: "Number plate" },
            { name: "status", label: "Status", type: "select", options: opts(["available", "on-delivery", "offline"]) },
          ]} />
      )}
    </>
  );
}
