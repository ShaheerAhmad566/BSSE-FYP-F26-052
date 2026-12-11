"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { useStore } from "@/app/_lib/store";
import { Badge, Button, EmptyState, Field, FieldError, Input, Modal, NumberInput, SearchInput, Seg, Select, Tabs, useToast } from "@/app/_components/ui";
import { cx, isSameDay, money, todayISO, uid } from "@/app/_lib/utils";
import type { MenuItem, Order } from "@/app/_lib/types";
import { useRA } from "../../_components/context";
import Guard from "../../_components/Guard";
import Receipt, { type ReceiptData } from "../../_components/Receipt";
import { nextOrderNumber } from "../../_components/orderUtils";

interface Line { key: string; item: MenuItem; qty: number; variant: string }
type PayMethod = "cash" | "card" | "jazzcash" | "easypaisa" | "cod";

export default function POSPage() {
  const { db, add, mutate } = useStore();
  const { restaurant: r, role } = useRA();
  const toast = useToast();
  const sym = db.settings.currencySymbol;
  const cats = db.categories.filter((c) => c.restaurantId === r.id && c.active).sort((a, b) => a.sort - b.sort);
  const items = db.items.filter((i) => i.restaurantId === r.id && cats.some((c) => c.id === i.categoryId));
  const tables = db.tables.filter((t) => t.restaurantId === r.id && t.status !== "inactive").sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));
  const types = ([["dine-in", r.features.dineIn || r.features.qrOrdering], ["takeaway", r.features.takeaway], ["delivery", r.features.delivery]] as const).filter(([, on]) => on).map(([t]) => t);

  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [type, setType] = useState<string>(types[0] ?? "dine-in");
  const [table, setTable] = useState("");
  const [customer, setCustomer] = useState("");
  const [seating, setSeating] = useState("Family");
  const [discountId, setDiscountId] = useState("");
  const [pin, setPin] = useState("");
  const [variantFor, setVariantFor] = useState<MenuItem | null>(null);
  const [payOpen, setPayOpen] = useState<null | { orderId?: string }>(null);
  const [method, setMethod] = useState<PayMethod>("cash");
  const [received, setReceived] = useState(0);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [shiftOpen, setShiftOpen] = useState(false);
  const [counted, setCounted] = useState(0);
  const [tab, setTab] = useState<"new" | "bills">("new");

  const methods: PayMethod[] = ([["cash", r.payments.cash], ["card", r.payments.card], ["jazzcash", r.payments.jazzcash], ["easypaisa", r.payments.easypaisa], ["cod", r.payments.cod && type === "delivery"]] as const).filter(([, on]) => on).map(([m]) => m);
  const shown = items.filter((i) => (cat === "all" || i.categoryId === cat) && (!q || i.name.toLowerCase().includes(q.toLowerCase())));

  const subtotal = lines.reduce((s, l) => s + l.item.price * l.qty, 0);
  const discounts = db.discounts.filter((d) => d.restaurantId === r.id && d.active && (!d.endDate || d.endDate >= todayISO()) && r.features.discounts);
  const disc = discounts.find((d) => d.id === discountId);
  const discOk = !disc || subtotal >= disc.minOrder;
  const needPin = !!disc && r.pos.requireManagerForDiscount && !["owner", "manager"].includes(role);
  const pinOk = !needPin || db.staff.some((s) => s.restaurantId === r.id && ["owner", "manager"].includes(s.role) && s.active && s.pin === pin);
  const discount = disc && discOk && pinOk ? (disc.type === "percent" ? (subtotal * disc.value) / 100 : Math.min(disc.value, subtotal)) : 0;
  const base = subtotal - discount;
  const tax = (base * r.pos.taxPercent) / 100;
  const service = type === "dine-in" ? (base * r.pos.serviceCharge) / 100 : 0;
  const total = r.pos.roundOff ? Math.round(base + tax + service) : base + tax + service;

  const addItem = (item: MenuItem, variant = "") => {
    setLines((ls) => {
      const key = item.id + "|" + variant;
      const ex = ls.find((l) => l.key === key);
      return ex ? ls.map((l) => (l.key === key ? { ...l, qty: l.qty + 1 } : l)) : [...ls, { key, item, qty: 1, variant }];
    });
  };
  const setQty = (key: string, d: number) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, qty: l.qty + d } : l)).filter((l) => l.qty > 0));
  const reset = () => { setLines([]); setTable(""); setCustomer(""); setDiscountId(""); setPin(""); setReceived(0); setPosTried(false); };

  const [posTried, setPosTried] = useState(false);
  const posAll: Record<string, string> = {
    cart: !lines.length ? "Add at least one item to the order" : "",
    table: type === "dine-in" && !table ? "Select a table for dine-in orders" : "",
    discount: disc && !discOk ? `Minimum order of ${money(disc.minOrder, sym)} required for this discount` : "",
    pin: disc && !pinOk ? (pin ? "Incorrect manager PIN" : "Manager PIN is required for this discount") : "",
  };
  const posErr = posTried ? posAll : {};
  const validate = () => {
    setPosTried(true);
    return Object.values(posAll).find(Boolean) ? "Please fix the highlighted fields" : null;
  };

  const createOrder = (payment: Order["payment"]): Order => {
    const order: Order = {
      id: uid("ord"), number: nextOrderNumber(db), restaurantId: r.id, table: type === "dine-in" ? table : "—", type: type as Order["type"],
      customer: customer || "Walk-in", items: lines.reduce((s, l) => s + l.qty, 0), total, status: "pending", payment, createdAt: new Date().toISOString(), seating: r.features.seatingQuestion ? seating : "",
    };
    mutate((d) => ({
      ...d,
      orders: [order, ...d.orders],
      tables: type === "dine-in" ? d.tables.map((t) => (t.restaurantId === r.id && t.number === table ? { ...t, status: "occupied" as const } : t)) : d.tables,
    }), { action: `Created POS order (${payment === "unpaid" ? "unpaid" : payment})`, target: `${r.name} / ${order.number}`, module: "POS" });
    return order;
  };

  const sendToKitchen = () => {
    const e = validate(); if (e) return toast(e, "error");
    const o = createOrder("unpaid");
    toast(`${o.number} sent to kitchen`);
    reset();
  };

  const confirmPay = () => {
    if (payOpen?.orderId) {
      // purana open bill
      const o = db.orders.find((x) => x.id === payOpen.orderId);
      if (!o) return;
      if (method === "cash" && received && received < o.total) return toast("Received amount is less than the bill", "error");
      const done = o.status === "served";
      mutate((d) => ({
        ...d,
        orders: d.orders.map((x) => (x.id === o.id ? { ...x, payment: method, status: done ? "completed" : x.status } : x)),
        tables: done && o.table !== "—" ? d.tables.map((t) => (t.restaurantId === r.id && t.number === o.table ? { ...t, status: "free" as const } : t)) : d.tables,
      }), { action: `Bill paid (${method})`, target: `${r.name} / ${o.number}`, module: "POS" });
      setReceipt({ order: { ...o, payment: method }, lines: [{ name: `${o.items} items`, qty: 1, price: o.total }], subtotal: o.total, discount: 0, tax: 0, service: 0, total: o.total, received: method === "cash" ? received : undefined });
      setPayOpen(null); setReceived(0);
      return;
    }
    const e = validate(); if (e) return toast(e, "error");
    if (method === "cash" && received && received < total) return toast("Received amount is less than the bill", "error");
    const o = createOrder(method);
    setReceipt({ order: o, lines: lines.map((l) => ({ name: l.item.name + (l.variant ? ` (${l.variant})` : ""), qty: l.qty, price: l.item.price })), subtotal, discount, tax, service, total, received: method === "cash" ? received : undefined });
    setPayOpen(null);
    reset();
  };

  const today = db.orders.filter((o) => o.restaurantId === r.id && isSameDay(o.createdAt));
  const openBills = db.orders.filter((o) => o.restaurantId === r.id && o.payment === "unpaid" && o.status !== "cancelled");
  const cashExpected = today.filter((o) => o.payment === "cash" && o.status !== "cancelled").reduce((s, o) => s + o.total, 0);

  return (
    <Guard feature={["pos"]} perm="processPayments">
      <div className="flex between center wrap gap8">
        <Tabs value={tab} onChange={setTab} items={[{ value: "new", label: "New order", icon: "plus" }, { value: "bills", label: "Open bills", icon: "receipt", count: openBills.length }]} />
        <div className="flex gap8"><Button variant="ghost" icon="cash" onClick={() => { setCounted(cashExpected); setShiftOpen(true); }}>Shift close</Button></div>
      </div>

      {tab === "bills" ? (
        <div className="card">
          {!openBills.length ? <EmptyState icon="checkCircle" title="No open bills" /> : (
            <div className="list">
              {openBills.map((o) => (
                <div key={o.id} className="list-item">
                  <div className="grow"><div className="semi">{o.number} • {o.table !== "—" ? `Table ${o.table}` : o.type}</div><div className="tiny muted">{o.customer} • {o.items} items</div></div>
                  <Badge status={o.status} /><b>{money(o.total, sym)}</b>
                  <Button size="sm" onClick={() => { setMethod(methods[0] ?? "cash"); setReceived(0); setPayOpen({ orderId: o.id }); }}>Take payment</Button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="pos">
          <div className="card">
            <div className="flex gap8 wrap center mb12">
              <SearchInput value={q} onChange={setQ} placeholder="Item search..." />
              <div className="seg" style={{ overflowX: "auto", maxWidth: "100%" }}>
                <button className={cx(cat === "all" && "on")} onClick={() => setCat("all")}>All</button>
                {cats.map((c) => <button key={c.id} className={cx(cat === c.id && "on")} onClick={() => setCat(c.id)}>{c.name}</button>)}
              </div>
            </div>
            {!items.length ? <EmptyState icon="food" title="Menu is empty" text="Add items from the Menu page first" /> : (
              <div className="pos-items">
                {shown.map((i) => (
                  <button key={i.id} className="pos-item" disabled={!i.available} onClick={() => (i.variants.trim() ? setVariantFor(i) : addItem(i))}>
                    <div className="ph">{i.image ? <img src={i.image} alt="" /> : i.name.slice(0, 2).toUpperCase()}</div>
                    <div className="semi small ellipsis">{i.name}</div>
                    <div className="flex between center"><b className="small text-primary">{money(i.price, sym)}</b>{!i.available ? <span className="tiny text-red">Out</span> : i.isVeg ? <span className="tiny text-green">Veg</span> : null}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="card" style={{ position: "sticky", top: 96 }}>
            <div className="card-head"><div className="card-title">Current order</div>{lines.length > 0 && <button className="tiny text-red semi" onClick={reset}>Clear</button>}</div>
            {types.length > 1 && <Seg value={type} onChange={(v) => setType(v)} items={types.map((t) => ({ value: t, label: t }))} />}
            <div className="form-grid mt12" style={{ gap: 10 }}>
              {type === "dine-in" && <Field label="Table" required error={posErr.table}><Select value={table} onChange={setTable} placeholder="Select" options={tables.map((t) => ({ value: t.number, label: `${t.number} • ${t.capacity}p${t.status === "occupied" ? " (occupied)" : ""}` }))} /></Field>}
              <Field label="Customer"><Input value={customer} onChange={setCustomer} placeholder="Walk-in" /></Field>
              {r.features.seatingQuestion && type === "dine-in" && <Field label="Seating" full><Seg value={seating} onChange={setSeating} items={["Single", "Couple", "Friends", "Family"].map((x) => ({ value: x, label: x }))} /></Field>}
            </div>
            <div className="mt12" style={{ maxHeight: 260, overflowY: "auto" }}>
              {lines.map((l) => (
                <div key={l.key} className="cart-line">
                  <div className="grow"><div className="small semi">{l.item.name}</div>{l.variant && <div className="tiny muted">{l.variant}</div>}</div>
                  <div className="qty"><button onClick={() => setQty(l.key, -1)}>−</button><span>{l.qty}</span><button onClick={() => setQty(l.key, 1)}>+</button></div>
                  <b className="small" style={{ minWidth: 64, textAlign: "right" }}>{money(l.item.price * l.qty, sym)}</b>
                </div>
              ))}
              {!lines.length && <div className="small muted" style={{ padding: "16px 0", textAlign: "center" }}>Click items to add them{posErr.cart && <div style={{ display: "flex", justifyContent: "center", marginTop: 6 }}><FieldError error={posErr.cart} /></div>}</div>}
            </div>
            {discounts.length > 0 && (
              <div className="mt12 flex col gap8">
                <Select value={discountId} onChange={setDiscountId} placeholder="Discount / promo (optional)" options={discounts.map((d) => ({ value: d.id, label: `${d.name} — ${d.type === "percent" ? d.value + "%" : money(d.value, sym)}${d.minOrder ? ` (min ${d.minOrder})` : ""}` }))} />
                {needPin && <Field error={posErr.pin}><Input value={pin} onChange={(v) => setPin(v.replace(/\D/g, "").slice(0, 6))} placeholder="Manager PIN (approval)" type="password" /></Field>}
                {disc && !discOk && <FieldError error={`Minimum order of ${money(disc.minOrder, sym)} required for this discount`} />}
              </div>
            )}
            <div className="divider" />
            <div className="flex col gap4 small">
              <div className="flex between"><span className="muted">Subtotal</span><span>{money(subtotal, sym)}</span></div>
              {discount > 0 && <div className="flex between text-green"><span>Discount</span><span>-{money(discount, sym)}</span></div>}
              <div className="flex between"><span className="muted">Tax {r.pos.taxPercent}%</span><span>{money(tax, sym)}</span></div>
              {service > 0 && <div className="flex between"><span className="muted">Service {r.pos.serviceCharge}%</span><span>{money(service, sym)}</span></div>}
              <div className="flex between h3 mt4"><span>Total</span><span>{money(total, sym)}</span></div>
            </div>
            <div className="grid g2 mt12" style={{ gap: 8 }}>
              <Button variant="outline" icon="flame" onClick={sendToKitchen} disabled={!lines.length}>Send to kitchen</Button>
              <Button icon="cash" disabled={!lines.length || !methods.length} onClick={() => { const e = validate(); if (e) return toast(e, "error"); setMethod(methods[0]); setReceived(0); setPayOpen({}); }}>Pay {money(total, sym)}</Button>
            </div>
            {!methods.length && <div className="tiny text-red mt8">No payment methods enabled — Settings → Payments</div>}
          </div>
        </div>
      )}

      <Modal open={!!variantFor} onClose={() => setVariantFor(null)} title={variantFor?.name ?? ""} size="sm">
        {variantFor && <div className="flex col gap8">
          {variantFor.variants.split(",").map((v) => v.trim()).filter(Boolean).map((v) => <Button key={v} variant="ghost" onClick={() => { addItem(variantFor, v); setVariantFor(null); }}>{v}</Button>)}
          {variantFor.addons && <div className="tiny muted">Add-ons: {variantFor.addons}</div>}
        </div>}
      </Modal>

      <Modal open={!!payOpen} onClose={() => setPayOpen(null)} title="Payment" size="sm"
        footer={<><Button variant="ghost" onClick={() => setPayOpen(null)}>Cancel</Button><Button icon="check" onClick={confirmPay}>Confirm</Button></>}>
        {(() => {
          const amount = payOpen?.orderId ? db.orders.find((o) => o.id === payOpen.orderId)?.total ?? 0 : total;
          return (
            <div className="flex col gap12">
              <div className="big" style={{ textAlign: "center" }}>{money(amount, sym)}</div>
              <div className="multi">{methods.map((m) => <button key={m} type="button" className={cx(method === m && "on")} onClick={() => setMethod(m)}>{m}</button>)}</div>
              {method === "cash" && <>
                <Field label="Received from customer (optional)" error={received > 0 && received < amount ? `Received amount is less than the bill (${money(amount, sym)})` : received < 0 ? "Amount cannot be negative" : ""}><NumberInput value={received} onChange={setReceived} /></Field>
                {received > amount && <div className="inner flex between"><span>Change to return</span><b>{money(received - amount, sym)}</b></div>}
              </>}
              {method !== "cash" && <div className="small muted">{method === "card" ? "Take payment on the card machine, then press Confirm." : "Press Confirm after the customer's payment is confirmed."}</div>}
            </div>
          );
        })()}
      </Modal>

      <Modal open={!!receipt} onClose={() => setReceipt(null)} title="Receipt" size="sm"
        footer={<><Button variant="ghost" onClick={() => setReceipt(null)}>Close</Button><Button icon="printer" onClick={() => window.print()}>Print</Button></>}>
        {receipt && <Receipt r={r} data={receipt} sym={sym} />}
      </Modal>

      <Modal open={shiftOpen} onClose={() => setShiftOpen(false)} title="Shift close — Cash reconciliation" size="sm"
        footer={<><Button variant="ghost" onClick={() => setShiftOpen(false)}>Cancel</Button><Button icon="check" onClick={() => {
          const diff = counted - cashExpected;
          add("notifications", { id: uid("nt"), title: "Shift close", message: `${r.name}: expected ${money(cashExpected, sym)}, counted ${money(counted, sym)}, difference ${money(diff, sym)}`, type: diff === 0 ? "success" : "warning", read: false, createdAt: new Date().toISOString(), link: "/notifications" },
            { action: `Shift close (difference ${Math.round(diff)})`, target: r.name, module: "POS" });
          toast(diff === 0 ? "Cash matches exactly ✔" : `Difference recorded: ${money(diff, sym)}`, diff === 0 ? "success" : "info");
          setShiftOpen(false);
        }}>Close shift</Button></>}>
        <div className="flex col gap12">
          <div className="inner flex between"><span>Today&apos;s cash orders</span><b>{today.filter((o) => o.payment === "cash").length}</b></div>
          <div className="inner flex between"><span>Expected cash (system)</span><b>{money(cashExpected, sym)}</b></div>
          <Field label="Counted cash in drawer"><NumberInput value={counted} onChange={setCounted} /></Field>
          <div className={cx("inner flex between", counted - cashExpected !== 0 && "text-red")}><span>Discrepancy</span><b>{money(counted - cashExpected, sym)}</b></div>
        </div>
      </Modal>
    </Guard>
  );
}
