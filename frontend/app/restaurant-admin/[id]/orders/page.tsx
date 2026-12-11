"use client";
import { useState } from "react";
import { useStore } from "@/app/_lib/store";
import { Badge, Button, Field, Modal, Seg, StatCard, Textarea, useToast } from "@/app/_components/ui";
import DataTable from "@/app/_components/data/DataTable";
import { opts } from "@/app/_components/data/helpers";
import { fmtDateTime, isSameDay, money } from "@/app/_lib/utils";
import type { Order, OrderStatus } from "@/app/_lib/types";
import { useRA } from "../../_components/context";
import Guard from "../../_components/Guard";
import { minsSince, useNow } from "../../_components/useNow";

const COLS: { status: OrderStatus; label: string; next?: OrderStatus; action?: string }[] = [
  { status: "pending", label: "New", next: "accepted", action: "Accept" },
  { status: "accepted", label: "Accepted", next: "preparing", action: "Start" },
  { status: "preparing", label: "Preparing", next: "ready", action: "Ready" },
  { status: "ready", label: "Ready", next: "served", action: "Served" },
];

export default function RAOrdersPage() {
  const { db, update, mutate } = useStore();
  const { restaurant: r, can } = useRA();
  const toast = useToast();
  const now = useNow();
  const [view, setView] = useState<"board" | "history">("board");
  const [voiding, setVoiding] = useState<{ order: Order; kind: "void" | "refund" } | null>(null);
  const [reason, setReason] = useState("");
  const [reasonErr, setReasonErr] = useState("");
  const sym = db.settings.currencySymbol;
  const orders = db.orders.filter((o) => o.restaurantId === r.id);
  const today = orders.filter((o) => isSameDay(o.createdAt) && o.status !== "cancelled");
  const canUpdate = can("updateOrders");
  const canVoid = can("refunds");

  const move = (o: Order, status: OrderStatus) => {
    const freeTable = status === "completed" && o.table !== "—";
    mutate((d) => ({
      ...d,
      orders: d.orders.map((x) => (x.id === o.id ? { ...x, status } : x)),
      tables: freeTable ? d.tables.map((t) => (t.restaurantId === r.id && t.number === o.table ? { ...t, status: "free" as const } : t)) : d.tables,
    }), { action: `Order ${status}`, target: `${r.name} / ${o.number}`, module: "Orders" });
    toast(`${o.number} → ${status}`);
  };

  const confirmVoid = () => {
    if (!voiding) return;
    if (reason.trim().length < 3) { setReasonErr(reason.trim() ? "Reason must be at least 3 characters" : "Reason is required"); return; }
    const { order: o, kind } = voiding;
    mutate((d) => ({
      ...d,
      orders: d.orders.map((x) => (x.id === o.id ? { ...x, status: "cancelled" as const } : x)),
      tables: o.table !== "—" ? d.tables.map((t) => (t.restaurantId === r.id && t.number === o.table ? { ...t, status: "free" as const } : t)) : d.tables,
    }), { action: `${kind === "void" ? "Void" : "Refund"}: ${reason.trim()}`, target: `${r.name} / ${o.number} (${money(o.total, sym)})`, module: "Orders" });
    toast(kind === "void" ? "Order voided" : "Refund recorded", "info");
    setVoiding(null); setReason("");
  };

  return (
    <Guard perm="viewOrders">
      <div className="grid g4">
        <StatCard label="Today's orders" value={today.length} icon="orders" />
        <StatCard label="Today's sales" value={money(today.reduce((s, o) => s + o.total, 0), sym)} icon="cash" />
        <StatCard label="In kitchen" value={orders.filter((o) => ["accepted", "preparing"].includes(o.status)).length} icon="flame" />
        <StatCard label="Unpaid" value={orders.filter((o) => o.payment === "unpaid" && o.status !== "cancelled").length} icon="receipt" />
      </div>
      <Seg value={view} onChange={setView} items={[{ value: "board", label: "Live board" }, { value: "history", label: "History" }]} />

      {view === "board" ? (
        <div className="board">
          {COLS.map((c) => {
            const list = orders.filter((o) => o.status === c.status).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
            return (
              <div key={c.status} className="board-col">
                <h4><span>{c.label}</span><span className="chip">{list.length}</span></h4>
                {list.map((o) => {
                  const m = minsSince(o.createdAt, now);
                  return (
                    <div key={o.id} className={`ticket ${m > 25 && c.status !== "ready" ? "late" : ""}`}>
                      <div className="flex between center"><b>{o.number}</b><span className={`tiny semi ${m > 25 ? "text-red" : "muted"}`}>{m} min</span></div>
                      <div className="small mt4">{o.table !== "—" ? `Table ${o.table}` : o.type} • {o.items} items</div>
                      <div className="tiny muted">{o.customer}{o.seating ? ` • ${o.seating}` : ""}</div>
                      <div className="flex between center mt8">
                        <Badge status={o.payment === "unpaid" ? "unpaid" : "paid"}>{o.payment}</Badge>
                        <b className="small">{money(o.total, sym)}</b>
                      </div>
                      <div className="flex gap4 mt8">
                        {canUpdate && c.next && <Button size="xs" onClick={() => move(o, c.next!)}>{c.action}</Button>}
                        {canVoid && <Button size="xs" variant="ghost" onClick={() => setVoiding({ order: o, kind: "void" })}>Void</Button>}
                      </div>
                    </div>
                  );
                })}
                {!list.length && <div className="tiny muted" style={{ textAlign: "center", padding: 20 }}>Empty</div>}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card">
          <DataTable rows={orders} searchKeys={["number", "customer", "table"]} exportName={`${r.slug}-orders`}
            filters={[{ key: "status", label: "Status", options: opts(["pending", "accepted", "preparing", "ready", "served", "completed", "cancelled"]) }, { key: "type", label: "Type", options: opts(["dine-in", "takeaway", "delivery"]) }, { key: "payment", label: "Payment", options: opts(["cash", "card", "jazzcash", "easypaisa", "cod", "unpaid"]) }]}
            columns={[
              { key: "number", label: "Order", render: (o: Order) => <div><b>{o.number}</b><div className="tiny muted">{o.customer}</div></div> },
              { key: "type", label: "Type", render: (o: Order) => <span className="small" style={{ textTransform: "capitalize" }}>{o.type}{o.table !== "—" ? ` • ${o.table}` : ""}</span> },
              { key: "items", label: "Items" },
              { key: "total", label: "Amount", render: (o: Order) => <b>{money(o.total, sym)}</b> },
              { key: "payment", label: "Payment", render: (o: Order) => <Badge status={o.payment === "unpaid" ? "unpaid" : "paid"}>{o.payment}</Badge> },
              { key: "createdAt", label: "Time", render: (o: Order) => <span className="small muted">{fmtDateTime(o.createdAt)}</span> },
              { key: "status", label: "Status", render: (o: Order) => <Badge status={o.status} /> },
            ]}
            actions={(o: Order) => (<>
              {canUpdate && o.status === "served" && <Button size="xs" variant="soft" onClick={() => move(o, "completed")}>Complete</Button>}
              {canVoid && o.status === "completed" && o.payment !== "unpaid" && r.pos.allowRefunds && <Button size="xs" variant="ghost" onClick={() => setVoiding({ order: o, kind: "refund" })}>Refund</Button>}
              {canUpdate && o.payment === "unpaid" && o.status !== "cancelled" && <Button size="xs" variant="ghost" onClick={() => { update("orders", o.id, { payment: "cash" }, { action: "Cash payment mark", target: o.number, module: "Orders" }); toast("Paid (cash)"); }}>Paid</Button>}
            </>)} />
          {!r.pos.allowRefunds && <div className="tiny muted mt8">Refunds are disabled — enable &quot;Refunds allowed&quot; in Settings → POS.</div>}
        </div>
      )}

      <Modal open={!!voiding} onClose={() => { setVoiding(null); setReasonErr(""); }} title={voiding?.kind === "void" ? `Void ${voiding?.order.number}` : `Refund ${voiding?.order.number}`} size="sm"
        footer={<><Button variant="ghost" onClick={() => setVoiding(null)}>Cancel</Button><Button variant="danger" onClick={confirmVoid}>{voiding?.kind === "void" ? "Void order" : "Refund"}</Button></>}>
        <Field label="Reason (required — saved to the record)" required error={reasonErr}><Textarea value={reason} onChange={(x) => { setReason(x); setReasonErr(""); }} placeholder="e.g. customer cancelled the order" /></Field>
      </Modal>
    </Guard>
  );
}
