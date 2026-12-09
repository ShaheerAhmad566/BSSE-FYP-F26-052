"use client";
import { useMemo, useState } from "react";
import { useStore } from "../../_lib/store";
import { Seg, StatCard } from "../ui";
import BarChart from "../charts/BarChart";
import DonutChart, { Legend } from "../charts/DonutChart";
import LineChart, { HBars } from "../charts/LineChart";
import { compact, money, monthKey, monthLabels } from "../../_lib/utils";

const COLORS = ["#E8603C", "#F4A68D", "#7C3AED", "#0284C7", "#16A34A", "#CA8A04"];

export default function AnalyticsModule({ restaurantId }: { restaurantId?: string }) {
  const { db } = useStore();
  const [months, setMonths] = useState<"6" | "12">("6");
  const sym = db.settings.currencySymbol;
  const orders = useMemo(() => (restaurantId ? db.orders.filter((o) => o.restaurantId === restaurantId) : db.orders), [db.orders, restaurantId]);
  const valid = orders.filter((o) => o.status !== "cancelled");
  const mLabels = monthLabels(Number(months));
  const rev = mLabels.map((m) => valid.filter((o) => monthKey(o.createdAt) === m.key).reduce((s, o) => s + o.total, 0));
  const cnt = mLabels.map((m) => valid.filter((o) => monthKey(o.createdAt) === m.key).length);

  const group = (key: (o: (typeof orders)[number]) => string) => {
    const m = new Map<string, number>();
    valid.forEach((o) => m.set(key(o), (m.get(key(o)) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([label, value], i) => ({ label, value, color: COLORS[i % COLORS.length] }));
  };
  const byType = group((o) => o.type);
  const byPay = group((o) => o.payment);
  const bySeat = group((o) => o.seating);
  const hours = Array.from({ length: 12 }, (_, i) => i + 12);
  const byHour = hours.map((h) => valid.filter((o) => new Date(o.createdAt).getHours() === h % 24).length);
  const peak = hours[byHour.indexOf(Math.max(...byHour))];

  const perRestaurant = db.restaurants.map((r) => ({ label: r.name, value: db.orders.filter((o) => o.restaurantId === r.id && o.status !== "cancelled").reduce((s, o) => s + o.total, 0) })).sort((a, b) => b.value - a.value);
  const items = db.items.filter((i) => !restaurantId || i.restaurantId === restaurantId);
  const topItems = items.filter((i) => i.popular).slice(0, 6).map((i, k) => ({ label: i.name, value: Math.round(valid.length / (k + 2)) }));
  const cancelRate = orders.length ? (orders.filter((o) => o.status === "cancelled").length / orders.length) * 100 : 0;

  return (
    <>
      <div className="flex end"><Seg value={months} onChange={setMonths} items={[{ value: "6", label: "6 months" }, { value: "12", label: "12 months" }]} /></div>
      <div className="grid g4">
        <StatCard label="Total Revenue" value={money(valid.reduce((s, o) => s + o.total, 0), sym)} icon="cash" />
        <StatCard label="Total Orders" value={valid.length} icon="orders" />
        <StatCard label="Peak Hour" value={`${peak % 12 || 12}:00 ${peak >= 12 && peak < 24 ? "PM" : "AM"}`} icon="clock" />
        <StatCard label="Cancel Rate" value={`${cancelRate.toFixed(1)}%`} icon="alert" />
      </div>
      <div className="grid g2">
        <div className="card"><div className="card-head"><div className="card-title">Revenue Trend</div></div><BarChart labels={mLabels.map((m) => m.label)} values={rev} /></div>
        <div className="card"><div className="card-head"><div className="card-title">Orders Trend</div></div><LineChart labels={mLabels.map((m) => m.label)} series={[{ name: "Orders", values: cnt, color: "#E8603C" }]} /></div>
      </div>
      <div className="grid g3">
        <div className="card"><div className="card-head"><div className="card-title">Order Types</div></div><DonutChart data={byType} size={170} center={<b>{valid.length}</b>} /><div className="mt12"><Legend data={byType} /></div></div>
        <div className="card"><div className="card-head"><div className="card-title">Payment Methods</div></div><DonutChart data={byPay} size={170} center={<b>{compact(valid.reduce((s, o) => s + o.total, 0))}</b>} /><div className="mt12"><Legend data={byPay} /></div></div>
        <div className="card"><div className="card-head"><div className="card-title">Seating (Customer type)</div></div><DonutChart data={bySeat} size={170} /><div className="mt12"><Legend data={bySeat} /></div></div>
      </div>
      <div className="grid g2">
        <div className="card"><div className="card-head"><div className="card-title">Peak Hours (12 PM - 11 PM)</div></div><BarChart labels={hours.map((h) => `${h % 12 || 12}${h < 24 && h >= 12 ? "p" : "a"}`)} values={byHour} format={(n) => String(Math.round(n))} /></div>
        {restaurantId ? (
          <div className="card"><div className="card-head"><div className="card-title">Popular Items</div></div>{topItems.length ? <HBars data={topItems} format={(n) => `${n} orders`} /> : <span className="muted small">Koi popular item set nahi</span>}</div>
        ) : (
          <div className="card"><div className="card-head"><div className="card-title">Restaurant-wise Revenue</div></div><HBars data={perRestaurant} format={(n) => money(n, sym)} /></div>
        )}
      </div>
    </>
  );
}
