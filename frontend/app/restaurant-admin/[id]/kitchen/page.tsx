"use client";
import { useStore } from "@/app/_lib/store";
import { Button, EmptyState, Icon, useToast } from "@/app/_components/ui";
import type { Order, OrderStatus } from "@/app/_lib/types";
import { useRA } from "../../_components/context";
import Guard from "../../_components/Guard";
import { minsSince, useNow } from "../../_components/useNow";

const STAGES: { status: OrderStatus; label: string; next: OrderStatus; action: string; color: string }[] = [
  { status: "pending", label: "New orders", next: "accepted", action: "Accept", color: "var(--blue)" },
  { status: "accepted", label: "Queue", next: "preparing", action: "Start cooking", color: "var(--primary)" },
  { status: "preparing", label: "Preparing", next: "ready", action: "Ready ✔", color: "var(--green)" },
];

// Kitchen Display System — bari screen ke liye, table-wise orders
export default function KitchenPage() {
  const { db, update } = useStore();
  const { restaurant: r } = useRA();
  const toast = useToast();
  const now = useNow(15000);
  const orders = db.orders.filter((o) => o.restaurantId === r.id);
  const items = db.items.filter((i) => i.restaurantId === r.id);
  const avgPrep = Math.round(items.reduce((s, i) => s + i.prepTime, 0) / (items.length || 1)) || 15;
  const go = (o: Order, s: OrderStatus) => { update("orders", o.id, { status: s }, { action: `Kitchen: ${s}`, target: `${r.name} / ${o.number}`, module: "Kitchen" }); toast(`${o.number}: ${s}`); };
  const ready = orders.filter((o) => o.status === "ready");

  return (
    <Guard feature={["kds"]} perm="updateOrders">
      <div className="flex between center wrap gap8">
        <div className="small muted">Average prep time: <b>{avgPrep} min</b> • orders older than {avgPrep} min are shown in red</div>
        <span className="chip"><Icon name="checkCircle" size={14} /> Ready (waiting for waiter): <b>{ready.length}</b></span>
      </div>
      <div className="board" style={{ gridTemplateColumns: "repeat(3, minmax(260px, 1fr))" }}>
        {STAGES.map((st) => {
          const list = orders.filter((o) => o.status === st.status).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
          return (
            <div key={st.status} className="board-col" style={{ borderTop: `4px solid ${st.color}` }}>
              <h4><span>{st.label}</span><span className="chip">{list.length}</span></h4>
              {list.map((o) => {
                const m = minsSince(o.createdAt, now);
                return (
                  <div key={o.id} className={`ticket ${m > avgPrep ? "late" : ""}`}>
                    <div className="flex between center">
                      <span className="h3">{o.table !== "—" ? o.table : o.type.toUpperCase()}</span>
                      <span className={`semi ${m > avgPrep ? "text-red" : ""}`}><Icon name="clock" size={13} /> {m}m</span>
                    </div>
                    <div className="small mt4">{o.number} • <b>{o.items} items</b></div>
                    <div className="tiny muted">{o.customer}{o.seating ? ` • ${o.seating}` : ""}</div>
                    <Button block className="mt8" onClick={() => go(o, st.next)}>{st.action}</Button>
                  </div>
                );
              })}
              {!list.length && <EmptyState icon="checkCircle" title="Clear all" />}
            </div>
          );
        })}
      </div>
    </Guard>
  );
}
