"use client";
import { useState } from "react";
import { useStore } from "../../_lib/store";
import { Badge, Button, Drawer, Icon, Select, StatCard, useConfirm, useToast } from "../ui";
import DataTable, { type Column } from "../data/DataTable";
import FormModal from "../data/FormModal";
import { RestaurantCell, opts, restaurantOptions } from "../data/helpers";
import { cx, fmtDateTime, isSameDay, money, uid } from "../../_lib/utils";
import type { Order, OrderStatus } from "../../_lib/types";

const FLOW: OrderStatus[] = ["pending", "accepted", "preparing", "ready", "served", "completed"];

export default function OrdersModule({ restaurantId, initialQuery = "" }: { restaurantId?: string; initialQuery?: string }) {
  const { db, update, add } = useStore();
  const toast = useToast();
  const confirm = useConfirm();
  const [openId, setOpenId] = useState<string | null>(initialQuery ? db.orders.find((o) => o.number === initialQuery)?.id ?? null : null);
  const [creating, setCreating] = useState(false);
  const sym = db.settings.currencySymbol;
  const rows = restaurantId ? db.orders.filter((o) => o.restaurantId === restaurantId) : db.orders;
  const open = db.orders.find((o) => o.id === openId) ?? null;
  const valid = rows.filter((o) => o.status !== "cancelled");
  const today = valid.filter((o) => isSameDay(o.createdAt));

  const setStatus = (o: Order, status: OrderStatus) => { update("orders", o.id, { status }, { action: `Order status: ${status}`, target: o.number, module: "Orders" }); toast(`${o.number} → ${status}`); };

  const columns: Column<Order>[] = [
    { key: "number", label: "Order", render: (o) => <div><div className="semi">{o.number}</div><div className="tiny muted">{o.customer}</div></div> },
    ...(restaurantId ? [] : [{ key: "restaurantId", label: "Restaurant", render: (o: Order) => <RestaurantCell id={o.restaurantId} />, value: (o: Order) => db.restaurants.find((r) => r.id === o.restaurantId)?.name ?? "" }]),
    { key: "type", label: "Type", render: (o) => <span className="small" style={{ textTransform: "capitalize" }}>{o.type}{o.table !== "—" ? ` • ${o.table}` : ""}</span> },
    { key: "items", label: "Items" },
    { key: "total", label: "Amount", render: (o) => <b>{money(o.total, sym)}</b> },
    { key: "payment", label: "Payment", render: (o) => <Badge status={o.payment === "unpaid" ? "unpaid" : "paid"}>{o.payment}</Badge> },
    { key: "createdAt", label: "Time", render: (o) => <span className="small muted">{fmtDateTime(o.createdAt)}</span> },
    { key: "status", label: "Status", render: (o) => <Badge status={o.status} /> },
  ];

  return (
    <>
      <div className="grid g4">
        <StatCard label="Today's Orders" value={today.length} icon="orders" />
        <StatCard label="Today's Revenue" value={money(today.reduce((s, o) => s + o.total, 0), sym)} icon="cash" />
        <StatCard label="Live (in kitchen)" value={rows.filter((o) => ["pending", "accepted", "preparing", "ready"].includes(o.status)).length} icon="flame" />
        <StatCard label="Avg Order Value" value={money(valid.reduce((s, o) => s + o.total, 0) / (valid.length || 1), sym)} icon="chart" />
      </div>
      <div className="card">
        <DataTable rows={rows} columns={columns} searchKeys={["number", "customer", "table"]} exportName="orders" onRowClick={(o) => setOpenId(o.id)}
          filters={[
            ...(restaurantId ? [] : [{ key: "restaurantId", label: "Restaurant", options: restaurantOptions(db) }]),
            { key: "status", label: "Status", options: opts(["pending", "accepted", "preparing", "ready", "served", "completed", "cancelled"]) },
            { key: "type", label: "Type", options: opts(["dine-in", "takeaway", "delivery"]) },
            { key: "payment", label: "Payment", options: opts(["cash", "card", "jazzcash", "easypaisa", "cod", "unpaid"]) },
          ]}
          toolbar={<Button size="sm" variant="outline" icon="plus" onClick={() => setCreating(true)}>Test order</Button>}
          actions={(o) => <button className="act" title="Details" onClick={() => setOpenId(o.id)}><Icon name="eye" size={16} /></button>}
        />
      </div>

      <Drawer open={!!open} onClose={() => setOpenId(null)} title={`Order ${open?.number ?? ""}`}
        footer={open && <>
          {open.status !== "cancelled" && open.status !== "completed" && <Button variant="danger" onClick={async () => { if (await confirm({ title: "Order cancel karein?", message: "Customer ko notify kiya jayega.", confirmText: "Cancel order" })) setStatus(open, "cancelled"); }}>Cancel order</Button>}
          <Button variant="ghost" icon="printer" onClick={() => window.print()}>Print</Button>
        </>}>
        {open && (
          <div className="flex col gap16">
            <div className="flex between center"><RestaurantCell id={open.restaurantId} /><Badge status={open.status} /></div>
            <dl className="kv">
              <dt>Customer</dt><dd>{open.customer}</dd>
              <dt>Type</dt><dd style={{ textTransform: "capitalize" }}>{open.type}</dd>
              <dt>Table</dt><dd>{open.table}</dd>
              <dt>Seating</dt><dd>{open.seating}</dd>
              <dt>Items</dt><dd>{open.items}</dd>
              <dt>Amount</dt><dd className="bold">{money(open.total, sym)}</dd>
              <dt>Payment</dt><dd><Badge status={open.payment === "unpaid" ? "unpaid" : "paid"}>{open.payment}</Badge></dd>
              <dt>Time</dt><dd>{fmtDateTime(open.createdAt)}</dd>
            </dl>
            <div>
              <div className="label mb8">Order timeline</div>
              <div className="timeline">
                {FLOW.map((st) => {
                  const done = open.status !== "cancelled" && FLOW.indexOf(open.status) >= FLOW.indexOf(st);
                  return (
                    <div key={st} className={cx("tl", done && "done")}>
                      <span className="d"><Icon name={done ? "check" : "clock"} size={13} /></span>
                      <div className="grow flex between center"><span className="semi small" style={{ textTransform: "capitalize" }}>{st}</span>
                        {!done && open.status !== "cancelled" && <Button size="xs" variant="soft" onClick={() => setStatus(open, st)}>Mark</Button>}</div>
                    </div>
                  );
                })}
              </div>
            </div>
            {open.payment === "unpaid" && open.status !== "cancelled" && (
              <div className="inner flex center gap8">
                <span className="small grow">Payment pending</span>
                <Select className="sm" value="" placeholder="Paid mark karein..." options={opts(["cash", "card", "jazzcash", "easypaisa"])} onChange={(v) => { if (v) { update("orders", open.id, { payment: v as Order["payment"] }); toast("Payment mark ho gayi"); } }} />
              </div>
            )}
          </div>
        )}
      </Drawer>

      <FormModal open={creating} onClose={() => setCreating(false)} title="Test order banayein"
        initial={{ restaurantId: restaurantId ?? db.restaurants[0]?.id ?? "", customer: "Test Customer", type: "dine-in", table: "T-01", items: 2, total: 1500, seating: "Family" }}
        fields={[
          ...(restaurantId ? [] : [{ name: "restaurantId", label: "Restaurant", type: "select" as const, required: true, options: restaurantOptions }]),
          { name: "customer", label: "Customer", required: true },
          { name: "type", label: "Type", type: "select", options: opts(["dine-in", "takeaway", "delivery"]) },
          { name: "table", label: "Table" },
          { name: "seating", label: "Seating", type: "select", options: opts(["Single", "Couple", "Friends", "Family"]) },
          { name: "items", label: "Items", type: "number" },
          { name: "total", label: `Amount (${sym})`, type: "number", required: true },
        ]}
        onSubmit={(v) => {
          const num = `DF-${1000 + db.orders.length + Math.floor(Math.random() * 90)}`;
          add("orders", { id: uid("ord"), number: num, restaurantId: v.restaurantId, table: v.type === "dine-in" ? v.table : "—", type: v.type, customer: v.customer, items: Number(v.items), total: Number(v.total), status: "pending", payment: "unpaid", createdAt: new Date().toISOString(), seating: v.seating }, { action: "Test order banaya", target: num, module: "Orders" });
          toast(`Order ${num} ban gaya`);
          setCreating(false);
        }} />
    </>
  );
}
