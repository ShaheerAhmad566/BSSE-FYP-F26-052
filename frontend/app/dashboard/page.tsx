"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "../_lib/store";
import { Badge, Button, Icon, Progress, Seg, StatCard, Avatar } from "../_components/ui";
import BarChart from "../_components/charts/BarChart";
import DonutChart, { Legend } from "../_components/charts/DonutChart";
import { RestaurantCell } from "../_components/data/helpers";
import { compact, fmtDateTime, isSameDay, money, monthKey, monthLabels, setupPercent, timeAgo } from "../_lib/utils";

export default function DashboardPage() {
  const { db } = useStore();
  const router = useRouter();
  const [range, setRange] = useState<"monthly" | "yearly">("monthly");
  const [ordRange, setOrdRange] = useState<"daily" | "weekly" | "monthly">("daily");
  const [now] = useState(() => Date.now());
  const sym = db.settings.currencySymbol;

  const s = useMemo(() => {
    const now = new Date();
    const valid = db.orders.filter((o) => o.status !== "cancelled");
    const today = valid.filter((o) => isSameDay(o.createdAt, now));
    const yest = new Date(now); yest.setDate(now.getDate() - 1);
    const yesterday = valid.filter((o) => isSameDay(o.createdAt, yest));
    const thisMonth = valid.filter((o) => monthKey(o.createdAt) === `${now.getFullYear()}-${now.getMonth()}`);
    const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonth = valid.filter((o) => monthKey(o.createdAt) === `${lm.getFullYear()}-${lm.getMonth()}`);
    const sum = (a: typeof valid) => a.reduce((x, o) => x + o.total, 0);
    const pct = (a: number, b: number) => (b ? ((a - b) / b) * 100 : a ? 100 : 0);
    const mrr = db.restaurants.filter((r) => r.status !== "suspended").reduce((x, r) => {
      const p = db.plans.find((pl) => pl.id === r.planId);
      return x + (p ? (p.period === "yearly" ? p.price / 12 : p.price) : 0);
    }, 0);
    return {
      today, todayRev: sum(today), todayTrend: pct(sum(today), sum(yesterday)), ordersTrend: pct(today.length, yesterday.length),
      monthRev: sum(thisMonth), monthTrend: pct(sum(thisMonth), sum(lastMonth)), mrr,
      active: db.orders.filter((o) => ["pending", "accepted", "preparing", "ready"].includes(o.status)).length,
    };
  }, [db]);

  const chart = useMemo(() => {
    if (range === "monthly") {
      const months = monthLabels(8);
      const vals = months.map((m) => db.orders.filter((o) => o.status !== "cancelled" && monthKey(o.createdAt) === m.key).reduce((x, o) => x + o.total, 0));
      return { labels: months.map((m) => m.label), values: vals };
    }
    const y = new Date().getFullYear();
    const years = [y - 3, y - 2, y - 1, y];
    return { labels: years.map(String), values: years.map((yr) => db.orders.filter((o) => o.status !== "cancelled" && new Date(o.createdAt).getFullYear() === yr).reduce((x, o) => x + o.total, 0)) };
  }, [db.orders, range]);
  const avg = chart.values.reduce((a, b) => a + b, 0) / (chart.values.length || 1);

  const top = useMemo(() => {
    const rev = db.restaurants.map((r) => ({ r, v: db.orders.filter((o) => o.restaurantId === r.id && o.status !== "cancelled").reduce((x, o) => x + o.total, 0) }));
    const max = Math.max(1, ...rev.map((x) => x.v));
    return rev.sort((a, b) => b.v - a.v).slice(0, 4).map((x) => ({ ...x, pct: Math.round((x.v / max) * 100) }));
  }, [db.orders, db.restaurants]);

  const statusSeg = [
    { label: "Live", value: db.restaurants.filter((r) => r.status === "live").length, color: "#E8603C" },
    { label: "Testing", value: db.restaurants.filter((r) => r.status === "testing").length, color: "#F4A68D" },
    { label: "Onboarding", value: db.restaurants.filter((r) => r.status === "onboarding").length, color: "#F9D0C2" },
    { label: "Suspended", value: db.restaurants.filter((r) => r.status === "suspended").length, color: "#B9A9A3" },
  ];

  const recent = useMemo(() => {
    const days = ordRange === "daily" ? 1 : ordRange === "weekly" ? 7 : 30;
    const from = now - days * 86400000;
    return db.orders.filter((o) => new Date(o.createdAt).getTime() >= from).slice(0, 7);
  }, [db.orders, ordRange, now]);

  const alerts = [
    ...db.invoices.filter((i) => i.status === "overdue").map((i) => ({ icon: "receipt", text: `Invoice ${i.number} overdue`, href: "/billing", tone: "red" })),
    ...db.tickets.filter((t) => t.priority === "urgent" && t.status !== "resolved" && t.status !== "closed").map((t) => ({ icon: "ticket", text: `Urgent ticket: ${t.subject}`, href: "/support", tone: "red" })),
    ...db.agreements.filter((a) => a.status === "signed" && new Date(a.endDate).getTime() - now < 15 * 86400000).map((a) => ({ icon: "fileSign", text: `Agreement jaldi expire: ${db.restaurants.find((r) => r.id === a.restaurantId)?.name}`, href: "/agreements", tone: "orange" })),
    ...db.agreements.filter((a) => a.status === "sent" || a.status === "draft").map((a) => ({ icon: "fileSign", text: `Agreement ${a.status}: ${db.restaurants.find((r) => r.id === a.restaurantId)?.name}`, href: "/agreements", tone: "orange" })),
    { icon: "box", text: `${db.stock.filter((x) => x.quantity <= x.minLevel).length} items low stock pe`, href: "/stock", tone: "orange" },
  ];

  const pipeline = (["onboarding", "testing", "live", "suspended"] as const).map((st) => ({ st, list: db.restaurants.filter((r) => r.status === st) }));

  return (
    <>
      <div className="dash">
        <div className="dash-col">
          <div className="grid g3">
            <StatCard label="Today's Revenue" value={money(s.todayRev, sym)} trend={s.todayTrend} />
            <StatCard label="Today's Orders" value={s.today.length} trend={s.ordersTrend} />
            <StatCard label="Active Orders (live)" value={s.active} trend={-4.2} />
          </div>

          <div className="grid g3">
            <div className="card span2">
              <div className="card-head">
                <div className="card-title">Platform Revenue</div>
                <Seg value={range} onChange={setRange} items={[{ value: "monthly", label: "Monthly" }, { value: "yearly", label: "Yearly" }]} />
              </div>
              <div className="big">{money(chart.values[chart.values.length - 1] ?? 0, sym)}</div>
              <div className="tiny muted mb8"><span className={s.monthTrend >= 0 ? "text-green" : "text-red"}>{s.monthTrend >= 0 ? "↑" : "↓"} {Math.abs(s.monthTrend).toFixed(1)}%</span> pichlay mahine se • avg {money(avg, sym)}</div>
              <BarChart labels={chart.labels} values={chart.values} height={210} />
            </div>
            <div className="card">
              <div className="card-head"><div className="card-title">Top Restaurants</div><Link href="/analytics" className="tiny text-primary semi">Sab</Link></div>
              <div className="list">
                {top.map(({ r, v, pct }) => (
                  <Link key={r.id} href={`/restaurants/${r.id}`} className="list-item">
                    <Avatar name={r.name} src={r.logo} square color={db.themes.find((t) => t.id === r.themeId)?.primary} />
                    <div className="grow">
                      <div className="semi small ellipsis">{r.name}</div>
                      <div className="tiny muted">{money(v, sym)} • {pct}%</div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="card-title">Recent Orders (sab restaurants)</div>
              <div className="flex gap8 center">
                <Seg value={ordRange} onChange={setOrdRange} items={[{ value: "daily", label: "Daily" }, { value: "weekly", label: "Weekly" }, { value: "monthly", label: "Monthly" }]} />
                <Button size="sm" variant="ghost" onClick={() => router.push("/orders")}>View all</Button>
              </div>
            </div>
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>Order ID</th><th>Restaurant</th><th>Type</th><th>Time</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>
                  {recent.map((o) => (
                    <tr key={o.id} className="clickable" onClick={() => router.push(`/orders?q=${o.number}`)}>
                      <td className="semi">{o.number}</td>
                      <td><RestaurantCell id={o.restaurantId} /></td>
                      <td className="small" style={{ textTransform: "capitalize" }}>{o.type}{o.table !== "—" ? ` • ${o.table}` : ""}</td>
                      <td className="small muted">{fmtDateTime(o.createdAt)}</td>
                      <td className="semi">{money(o.total, sym)}</td>
                      <td><Badge status={o.status} /></td>
                    </tr>
                  ))}
                  {!recent.length && <tr><td colSpan={6} className="muted" style={{ textAlign: "center", padding: 24 }}>Is range mein koi order nahi</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div><div className="card-title">Restaurants Setup Progress</div><div className="card-sub">Har restaurant ka system kitna tayyar hai</div></div>
              <Button size="sm" icon="plus" onClick={() => router.push("/restaurants/new")}>Add Restaurant</Button>
            </div>
            <div className="grid g2">
              {db.restaurants.map((r) => {
                const pct = setupPercent(db, r);
                return (
                  <Link key={r.id} href={`/restaurants/${r.id}`} className="list-item">
                    <Avatar name={r.name} src={r.logo} square color={db.themes.find((t) => t.id === r.themeId)?.primary} />
                    <div className="grow">
                      <div className="flex between center"><span className="semi small ellipsis">{r.name}</span><Badge status={r.status} /></div>
                      <div className="mt4"><Progress value={pct} small showLabel /></div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        <div className="dash-col">
          <div className="card">
            <div className="card-head"><div className="card-title">Platform Overview</div><Badge tone="gray">Live</Badge></div>
            <div className="grid g3" style={{ textAlign: "center", gap: 8 }}>
              <div><div className="tiny muted">Restaurants</div><div className="semi">{db.restaurants.length}</div></div>
              <div><div className="tiny muted">MRR</div><div className="semi">{sym} {compact(s.mrr)}</div></div>
              <div><div className="tiny muted">Open Tickets</div><div className="semi">{db.tickets.filter((t) => t.status === "open").length}</div></div>
            </div>
            <div className="mt16">
              <DonutChart data={statusSeg} size={210} thickness={24} center={<><div className="big">{db.restaurants.filter((r) => r.status === "live").length}</div><div className="small muted">Live Restaurants</div></>} />
            </div>
            <div className="mt12"><Legend data={statusSeg} /></div>
            <Button variant="outline" block className="mt16" onClick={() => router.push("/restaurants")}>View Details</Button>
          </div>

          <div className="card">
            <div className="card-head"><div className="card-title">Onboarding Pipeline</div></div>
            <div className="list">
              {pipeline.map((p) => (
                <div key={p.st} className="list-item">
                  <Badge status={p.st} />
                  <div className="grow small ellipsis muted">{p.list.map((r) => r.name).join(", ") || "—"}</div>
                  <b>{p.list.length}</b>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-head"><div className="card-title">Attention Needed</div><Badge status="pending">{alerts.length}</Badge></div>
            <div className="list">
              {alerts.map((a, i) => (
                <Link key={i} href={a.href} className="list-item">
                  <span className="stat-icon" style={a.tone === "red" ? { background: "var(--red-bg)", color: "var(--red)" } : undefined}><Icon name={a.icon} size={16} /></span>
                  <span className="small grow">{a.text}</span>
                  <Icon name="chevronRight" size={14} className="muted" />
                </Link>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-head"><div className="card-title">Team On Duty</div><Link href="/team" className="tiny text-primary semi">Manage</Link></div>
            <div className="list">
              {db.team.filter((t) => t.active).map((t) => (
                <div key={t.id} className="list-item">
                  <Avatar name={t.name} online={now - new Date(t.lastActive).getTime() < 86400000} />
                  <div className="grow"><div className="semi small">{t.name}</div><div className="tiny muted" style={{ textTransform: "capitalize" }}>{t.role.replace("-", " ")}</div></div>
                  <span className="tiny muted">{timeAgo(t.lastActive)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
