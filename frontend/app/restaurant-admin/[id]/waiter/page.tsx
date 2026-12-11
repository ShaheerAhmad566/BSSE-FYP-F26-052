"use client";
import { useStore } from "@/app/_lib/store";
import { Badge, Button, EmptyState, useToast } from "@/app/_components/ui";
import { money } from "@/app/_lib/utils";
import type { DiningTable } from "@/app/_lib/types";
import { useRA } from "../../_components/context";
import Guard from "../../_components/Guard";
import { minsSince, useNow } from "../../_components/useNow";

const NEXT: Record<DiningTable["status"], DiningTable["status"]> = { free: "occupied", occupied: "free", reserved: "occupied", inactive: "free" };

export default function WaiterPage() {
  const { db, update } = useStore();
  const { restaurant: r } = useRA();
  const toast = useToast();
  const now = useNow();
  const sym = db.settings.currencySymbol;
  const ready = db.orders.filter((o) => o.restaurantId === r.id && o.status === "ready").sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const served = db.orders.filter((o) => o.restaurantId === r.id && o.status === "served");
  const tables = db.tables.filter((t) => t.restaurantId === r.id).sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));

  return (
    <Guard feature={["waiterApp"]} perm="updateOrders">
      <div className="grid g2">
        <div className="card">
          <div className="card-head"><div className="card-title">Ready to serve 🔔</div><span className="chip">{ready.length}</span></div>
          {!ready.length ? <EmptyState icon="checkCircle" title="No orders ready yet" /> : (
            <div className="list">
              {ready.map((o) => (
                <div key={o.id} className="list-item">
                  <div className="grow"><div className="semi">{o.table !== "—" ? `Table ${o.table}` : o.type} • {o.number}</div><div className="tiny muted">{o.items} items • ordered {minsSince(o.createdAt, now)} min ago</div></div>
                  <Button size="sm" onClick={() => { update("orders", o.id, { status: "served" }, { action: "Order served", target: `${r.name} / ${o.number}`, module: "Waiter" }); toast(`${o.number} served`); }}>Served</Button>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="card">
          <div className="card-head"><div className="card-title">Served — bill pending</div><span className="chip">{served.length}</span></div>
          <div className="list">
            {served.map((o) => (
              <div key={o.id} className="list-item">
                <div className="grow"><div className="semi small">{o.table !== "—" ? `Table ${o.table}` : o.type} • {o.number}</div><div className="tiny muted">{money(o.total, sym)}</div></div>
                <Badge status={o.payment === "unpaid" ? "unpaid" : "paid"}>{o.payment}</Badge>
              </div>
            ))}
            {!served.length && <span className="small muted">None</span>}
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-head"><div><div className="card-title">Tables</div><div className="card-sub">Click a table to change its status (free ↔ occupied)</div></div>
          <div className="legend"><span><i style={{ background: "var(--line-2)" }} />Free</span><span><i style={{ background: "var(--primary)" }} />Occupied</span><span><i style={{ background: "var(--blue)" }} />Reserved</span></div></div>
        <div className="table-map">
          {tables.map((t) => (
            <button key={t.id} className={`tmap ${t.status}`} onClick={() => update("tables", t.id, { status: NEXT[t.status] }, { action: `Table ${NEXT[t.status]}`, target: `${r.name} / ${t.number}`, module: "Waiter" })}>
              <div className="h3">{t.number}</div><div className="tiny muted">{t.area} • {t.capacity}p</div><div className="tiny semi mt4" style={{ textTransform: "capitalize" }}>{t.status}</div>
            </button>
          ))}
        </div>
      </div>
    </Guard>
  );
}
