"use client";
import Link from "next/link";
import { useStore } from "../../_lib/store";
import { useCurrentRestaurant } from "./_hooks";
import { Badge, Icon, StatCard } from "../../_components/ui";
import BarChart from "../../_components/charts/BarChart";
import { FEATURES } from "../../_lib/features";
import { fmtDate, fmtDateTime, isSameDay, money, monthKey, monthLabels, setupSteps } from "../../_lib/utils";

export default function RestaurantOverview() {
  const { db } = useStore();
  const { r } = useCurrentRestaurant();
  const sym = db.settings.currencySymbol;
  const orders = db.orders.filter((o) => o.restaurantId === r.id);
  const valid = orders.filter((o) => o.status !== "cancelled");
  const today = valid.filter((o) => isSameDay(o.createdAt));
  const months = monthLabels(8);
  const vals = months.map((m) => valid.filter((o) => monthKey(o.createdAt) === m.key).reduce((s, o) => s + o.total, 0));
  const steps = setupSteps(db, r);
  const plan = db.plans.find((p) => p.id === r.planId);
  const onF = FEATURES.filter((f) => r.features[f.key]);

  return (
    <>
      <div className="grid g4">
        <StatCard label="Today's Revenue" value={money(today.reduce((s, o) => s + o.total, 0), sym)} icon="cash" />
        <StatCard label="Today's Orders" value={today.length} icon="orders" />
        <StatCard label="Total Revenue" value={money(valid.reduce((s, o) => s + o.total, 0), sym)} icon="chart" />
        <StatCard label="Menu Items / Tables" value={`${db.items.filter((i) => i.restaurantId === r.id).length} / ${db.tables.filter((t) => t.restaurantId === r.id).length}`} icon="food" />
      </div>
      <div className="grid g3">
        <div className="card span2">
          <div className="card-head"><div className="card-title">Monthly Revenue</div></div>
          <BarChart labels={months.map((m) => m.label)} values={vals} />
        </div>
        <div className="card">
          <div className="card-head"><div className="card-title">Setup Checklist</div><span className="chip">{steps.filter((s) => s.done).length}/{steps.length}</span></div>
          <div className="list">
            {steps.map((s) => (
              <Link key={s.key} href={s.href} className="list-item">
                <span className="stat-icon" style={s.done ? { background: "var(--green-bg)", color: "var(--green)" } : undefined}><Icon name={s.done ? "check" : "clock"} size={15} /></span>
                <span className="grow small semi">{s.label}</span>
                <Icon name="chevronRight" size={14} className="muted" />
              </Link>
            ))}
          </div>
        </div>
      </div>
      <div className="grid g3">
        <div className="card">
          <div className="card-head"><div className="card-title">Info</div><Link href={`/restaurants/${r.id}/profile`} className="tiny text-primary semi">Edit</Link></div>
          <dl className="kv">
            <dt>Owner</dt><dd>{r.owner}</dd><dt>Phone</dt><dd>{r.phone}</dd><dt>Email</dt><dd>{r.email || "—"}</dd>
            <dt>Address</dt><dd>{r.address || "—"}</dd><dt>Timing</dt><dd>{r.openingTime} - {r.closingTime}</dd>
            <dt>Plan</dt><dd>{plan?.name}</dd><dt>Joined</dt><dd>{fmtDate(r.createdAt)}</dd>
          </dl>
        </div>
        <div className="card">
          <div className="card-head"><div className="card-title">Active Features</div><Link href={`/restaurants/${r.id}/features`} className="tiny text-primary semi">Manage</Link></div>
          <div className="flex wrap gap8">{onF.map((f) => <span key={f.key} className="chip">{f.label}</span>)}{!onF.length && <span className="muted small">Koi feature on nahi</span>}</div>
        </div>
        <div className="card">
          <div className="card-head"><div className="card-title">Latest Orders</div><Link href={`/restaurants/${r.id}/orders`} className="tiny text-primary semi">Sab</Link></div>
          <div className="list">
            {orders.slice(0, 5).map((o) => (
              <div key={o.id} className="list-item"><div className="grow"><div className="small semi">{o.number} • {o.table}</div><div className="tiny muted">{fmtDateTime(o.createdAt)}</div></div><div className="right"><div className="small semi">{money(o.total, sym)}</div><Badge status={o.status} /></div></div>
            ))}
            {!orders.length && <span className="muted small">Abhi koi order nahi</span>}
          </div>
        </div>
      </div>
    </>
  );
}
