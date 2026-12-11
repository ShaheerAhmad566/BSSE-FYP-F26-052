"use client";
import type { Order, Restaurant } from "@/app/_lib/types";
import { fmtDateTime, money } from "@/app/_lib/utils";

export interface ReceiptLine { name: string; qty: number; price: number }
export interface ReceiptData { order: Order; lines: ReceiptLine[]; subtotal: number; discount: number; tax: number; service: number; total: number; received?: number }

// Thermal receipt jaisa (POS settings ke header/footer ke saath)
export default function Receipt({ r, data, sym }: { r: Restaurant; data: ReceiptData; sym: string }) {
  const { order: o } = data;
  return (
    <div style={{ background: "#fff", color: "#111", border: "1px dashed #bbb", borderRadius: 8, padding: 16, fontFamily: "monospace", fontSize: 12, maxWidth: 320, margin: "0 auto" }}>
      <div style={{ textAlign: "center", fontWeight: 700, fontSize: 14 }}>{r.name}</div>
      <div style={{ textAlign: "center", color: "#666" }}>{r.address}<br />{r.phone}</div>
      <div style={{ textAlign: "center", margin: "6px 0" }}>{r.pos.receiptHeader}</div>
      <div>{r.pos.invoicePrefix}-{o.number.replace(/\D/g, "")} • {o.table !== "—" ? `Table ${o.table}` : o.type}</div>
      <div>{fmtDateTime(o.createdAt)} • {o.customer}</div>
      <hr style={{ border: 0, borderTop: "1px dashed #bbb", margin: "8px 0" }} />
      {data.lines.map((l, i) => <div key={i} style={{ display: "flex", justifyContent: "space-between" }}><span>{l.name} x{l.qty}</span><span>{Math.round(l.price * l.qty)}</span></div>)}
      <hr style={{ border: 0, borderTop: "1px dashed #bbb", margin: "8px 0" }} />
      <div style={{ display: "flex", justifyContent: "space-between" }}><span>Subtotal</span><span>{Math.round(data.subtotal)}</span></div>
      {data.discount > 0 && <div style={{ display: "flex", justifyContent: "space-between" }}><span>Discount</span><span>-{Math.round(data.discount)}</span></div>}
      <div style={{ display: "flex", justifyContent: "space-between" }}><span>Tax {r.pos.taxPercent}%</span><span>{Math.round(data.tax)}</span></div>
      <div style={{ display: "flex", justifyContent: "space-between" }}><span>Service {r.pos.serviceCharge}%</span><span>{Math.round(data.service)}</span></div>
      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 14 }}><span>TOTAL</span><span>{money(data.total, sym)}</span></div>
      <div style={{ display: "flex", justifyContent: "space-between" }}><span>Paid ({o.payment})</span><span>{data.received ? Math.round(data.received) : Math.round(data.total)}</span></div>
      {!!data.received && data.received > data.total && <div style={{ display: "flex", justifyContent: "space-between" }}><span>Change</span><span>{Math.round(data.received - data.total)}</span></div>}
      <div style={{ textAlign: "center", marginTop: 8 }}>{r.pos.receiptFooter}</div>
    </div>
  );
}
