"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/app/_lib/store";
import { Badge, Icon, Seg, StatCard } from "@/app/_components/ui";
import BarChart from "@/app/_components/charts/BarChart";
import DonutChart, { Legend } from "@/app/_components/charts/DonutChart";
import { fmtDateTime, isSameDay, money, timeAgo, todayISO } from "@/app/_lib/utils";
import { useRA } from "../../_components/context";
import Guard from "../../_components/Guard";

export default function RADashboard() {
  const { db } = useStore();
  const { restaurant: r, base, has, can } = useRA();
  const [range, setRange] = useState<"7" | "30">("7");
  const [now] = useState(() => Date.now());
  const sym = db.settings.currencySymbol;
  const orders = useMemo(() => db.orders.filter((o) => o.restaurantId === r.id), [db.orders, r.id]);
  const valid = orders.filter((o) => o.status !== "cancelled");
  const today = valid.filter((o) => isSameDay(o.createdAt));
  const yest = valid.filter((o) => isSameDay(o.createdAt, new Date(now - 86400000)));
  const sum = (a: typeof valid) => a.reduce((s, o) => s + o.total, 0);
  const pct = (a: number, b: number) => (b ? ((a - b) / b) * 100 : a ? 100 : 0);
  const live = orders.filter((o) => ["pending", "accepted", "preparing", "ready"].includes(o.status));

  const days = Number(range);
  const chart = Array.from({ length: days }, (_, i) => {
    const d = new Date(now - (days - 1 - i) * 86400000);
    return { label: days === 7 ? d.toLocaleDateString("en-US", { weekday: "short" }) : String(d.getDate()), value: sum(valid.filter((o) => isSameDay(o.createdAt, d))) };
  });
  const byType = ["dine-in", "takeaway", "delivery"].map((t, i) => ({ label: t, value: valid.filter((o) => o.type === t).length, color: ["var(--primary)", "var(--accent)", "#8b7f7a"][i] })).filter((x) => x.value);
  const tables = db.tables.filter((t) => t.restaurantId === r.id);
  const low = db.stock.filter((s) => s.restaurantId === r.id && s.quantity <= s.minLevel);
  const resv = db.reservations.filter((x) => x.restaurantId === r.id && x.date >= todayISO() && ["pending", "confirmed"].includes(x.status)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 5);
  const popular = db.items.filter((i) => i.restaurantId === r.id && i.popular).slice(0, 5);

  return (
    <Guard perm="viewDashboard">
      <div className="flex between center wrap gap8">
        <div><div className="h2">Welcome back, {r.owner.split(" ")[0]} 👋</div><div className="small muted">{r.name} today — {new Date(now).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</div></div>
        <div className="flex gap8 wrap">
          {has(["pos"]) && can("processPayments") && <Link href={`${base}/pos`} className="btn btn-primary"><Icon name="plus" size={16} />New order</Link>}
          {can("manageMenu") && <Link href={`${base}/menu`} className="btn btn-ghost"><Icon name="food" size={16} />Menu</Link>}
        </div>
      </div>
      <div className="grid g4">
        <StatCard label="Today's sales" value={money(sum(today), sym)} trend={pct(sum(today), sum(yest))} />
        <StatCard label="Today's orders" value={today.length} trend={pct(today.length, yest.length)} />
        <StatCard label="Live orders" value={live.length} icon="flame" />
        <StatCard label="Avg order value" value={money(sum(valid) / (valid.length || 1), sym)} icon="chart" />
      </div>
      <div className="grid g3">
        <div className="card span2">
          <div className="card-head"><div className="card-title">Sales</div><Seg value={range} onChange={setRange} items={[{ value: "7", label: "7 days" }, { value: "30", label: "30 days" }]} /></div>
          <BarChart labels={chart.map((c) => c.label)} values={chart.map((c) => c.value)} height={220} />
        </div>
        <div className="card">
          <div className="card-head"><div className="card-title">Order types</div></div>
          <DonutChart data={byType} size={180} center={<><div className="big">{valid.length}</div><div className="tiny muted">orders</div></>} />
          <div className="mt12"><Legend data={byType} /></div>
        </div>
      </div>
      <div className="grid g3">
        <div className="card">
          <div className="card-head"><div className="card-title">Live orders</div><Link href={`${base}/orders`} className="tiny text-primary semi">All</Link></div>
          <div className="list">
            {live.slice(0, 6).map((o) => (
              <div key={o.id} className="list-item"><div className="grow"><div className="small semi">{o.number} • {o.table !== "—" ? o.table : o.type}</div><div className="tiny muted">{o.items} items • {timeAgo(o.createdAt)}</div></div><Badge status={o.status} /></div>
            ))}
            {!live.length && <span className="small muted">No live orders right now</span>}
          </div>
        </div>
        {(has(["qrOrdering", "dineIn"])) && (
          <div className="card">
            <div className="card-head"><div className="card-title">Tables</div><span className="chip">{tables.filter((t) => t.status === "occupied").length}/{tables.length} occupied</span></div>
            <div className="table-map" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(64px, 1fr))" }}>
              {tables.slice(0, 16).map((t) => <div key={t.id} className={`tmap ${t.status}`} style={{ padding: 8 }}><b className="small">{t.number}</b><div className="tiny muted">{t.capacity}p</div></div>)}
            </div>
          </div>
        )}
        <div className="card">
          <div className="card-head"><div className="card-title">Popular items</div></div>
          <div className="list">
            {popular.map((i) => <div key={i.id} className="list-item"><span className="stat-icon"><Icon name="star" size={15} /></span><span className="grow small semi">{i.name}</span><b className="small">{money(i.price, sym)}</b></div>)}
            {!popular.length && <span className="small muted">Add a &quot;Popular&quot; tag to an item in the menu</span>}
          </div>
        </div>
      </div>
      <div className="grid g2">
        {has(["reservations"]) && (
          <div className="card">
            <div className="card-head"><div className="card-title">Upcoming bookings</div><Link href={`${base}/reservations`} className="tiny text-primary semi">All</Link></div>
            <div className="list">
              {resv.map((x) => <div key={x.id} className="list-item"><div className="grow"><div className="small semi">{x.customer} • {x.guests} log</div><div className="tiny muted">{x.date} • {x.time} • {x.table || "table TBD"}</div></div><Badge status={x.status} /></div>)}
              {!resv.length && <span className="small muted">No upcoming bookings</span>}
            </div>
          </div>
        )}
        {has(["stock"]) && (
          <div className="card">
            <div className="card-head"><div className="card-title">Low stock alerts</div><Link href={`${base}/stock`} className="tiny text-primary semi">Stock</Link></div>
            <div className="list">
              {low.slice(0, 5).map((s) => <div key={s.id} className="list-item"><span className="stat-icon" style={{ background: "var(--red-bg)", color: "var(--red)" }}><Icon name="alert" size={15} /></span><span className="grow small semi">{s.name}</span><span className="small">{s.quantity} {s.unit} (min {s.minLevel})</span></div>)}
              {!low.length && <span className="small muted">All stock levels are fine ✔</span>}
            </div>
          </div>
        )}
      </div>
      <div className="small muted">Last order: {orders[0] ? fmtDateTime(orders[0].createdAt) : "—"}</div>
      {!has(["pos"]) && <div className="card small">The POS module is not enabled — <Link href={`${base}/plan`} className="text-primary semi">view plan</Link>.</div>}
    </Guard>
  );
}
