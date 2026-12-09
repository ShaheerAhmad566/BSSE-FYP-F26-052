"use client";
import { useStore } from "../../../_lib/store";
import { useCurrentRestaurant } from "../_hooks";
import { useDraft } from "../../../_lib/hooks";
import { Field, Input, NumberInput, SaveBar, Select, ToggleRow, useToast } from "../../../_components/ui";
import { money } from "../../../_lib/utils";

export default function PosTab() {
  const { db, update } = useStore();
  const { r } = useCurrentRestaurant();
  const toast = useToast();
  const { draft: d, set, dirty, reset, commit } = useDraft(r.pos);
  const sub = 2450;
  const tax = (sub * d.taxPercent) / 100, svc = (sub * d.serviceCharge) / 100;
  const total = d.roundOff ? Math.round(sub + tax + svc) : sub + tax + svc;
  const save = () => { update("restaurants", r.id, { pos: d }, { action: "POS settings update ki", target: r.name, module: "POS" }); commit(); toast("POS settings save"); };
  const sym = db.settings.currencySymbol;
  return (
    <>
      {!r.features.pos && <div className="card" style={{ background: "var(--orange-bg)", color: "var(--primary)", padding: 12 }}>POS feature is restaurant ke liye OFF hai — Feature Access se on karein.</div>}
      <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr) 320px" }}>
        <div className="flex col gap16">
          <div className="card">
            <div className="card-head"><div className="card-title">Billing & Tax</div></div>
            <div className="form-grid">
              <Field label="Tax (%)"><NumberInput value={d.taxPercent} onChange={(v) => set("taxPercent", v)} /></Field>
              <Field label="Service charge (%)"><NumberInput value={d.serviceCharge} onChange={(v) => set("serviceCharge", v)} /></Field>
              <Field label="Currency"><Select value={d.currency} onChange={(v) => set("currency", v)} options={["PKR", "USD", "AED", "GBP"].map((c) => ({ value: c, label: c }))} /></Field>
              <Field label="Invoice prefix"><Input value={d.invoicePrefix} onChange={(v) => set("invoicePrefix", v)} /></Field>
            </div>
          </div>
          <div className="card">
            <div className="card-head"><div className="card-title">Receipt & Printer</div></div>
            <div className="form-grid">
              <Field label="Receipt header" full><Input value={d.receiptHeader} onChange={(v) => set("receiptHeader", v)} /></Field>
              <Field label="Receipt footer" full><Input value={d.receiptFooter} onChange={(v) => set("receiptFooter", v)} /></Field>
              <Field label="Printer"><Select value={d.printerName} onChange={(v) => set("printerName", v)} options={["Thermal 80mm", "Thermal 58mm", "A4 Printer", "None"].map((c) => ({ value: c, label: c }))} /></Field>
            </div>
          </div>
          <div className="card">
            <div className="card-head"><div className="card-title">POS Rules</div></div>
            <div className="grid g2" style={{ gap: 8 }}>
              <ToggleRow title="Auto print receipt" desc="Payment ke baad khud print" checked={d.autoPrint} onChange={(v) => set("autoPrint", v)} />
              <ToggleRow title="Round off total" desc="Bill ko poore rupay mein" checked={d.roundOff} onChange={(v) => set("roundOff", v)} />
              <ToggleRow title="Split bill" desc="Ek table ka bill hisson mein" checked={d.allowSplitBill} onChange={(v) => set("allowSplitBill", v)} />
              <ToggleRow title="Refunds allowed" desc="Cashier refund kar sake" checked={d.allowRefunds} onChange={(v) => set("allowRefunds", v)} />
              <ToggleRow title="Discount pe manager approval" desc="Manual discount se pehle manager PIN" checked={d.requireManagerForDiscount} onChange={(v) => set("requireManagerForDiscount", v)} />
            </div>
          </div>
        </div>
        <div className="card" style={{ alignSelf: "start", position: "sticky", top: 96 }}>
          <div className="card-title mb12">Receipt Preview</div>
          <div style={{ background: "#fff", border: "1px dashed #ccc", borderRadius: 8, padding: 16, fontFamily: "monospace", fontSize: 12 }}>
            <div style={{ textAlign: "center", fontWeight: 700 }}>{r.name}</div>
            <div style={{ textAlign: "center" }} className="muted">{r.address}</div>
            <div style={{ textAlign: "center", margin: "6px 0" }}>{d.receiptHeader}</div>
            <div>{d.invoicePrefix}-00123 • Table T-04</div>
            <div className="divider" style={{ margin: "8px 0" }} />
            <div className="flex between"><span>Zinger Burger x2</span><span>1300</span></div>
            <div className="flex between"><span>Fries x1</span><span>350</span></div>
            <div className="flex between"><span>Drinks x2</span><span>800</span></div>
            <div className="divider" style={{ margin: "8px 0" }} />
            <div className="flex between"><span>Subtotal</span><span>{sub}</span></div>
            <div className="flex between"><span>Tax {d.taxPercent}%</span><span>{tax.toFixed(0)}</span></div>
            <div className="flex between"><span>Service {d.serviceCharge}%</span><span>{svc.toFixed(0)}</span></div>
            <div className="flex between bold"><span>TOTAL</span><span>{money(total, d.currency === "PKR" ? sym : d.currency)}</span></div>
            <div style={{ textAlign: "center", marginTop: 8 }}>{d.receiptFooter}</div>
          </div>
        </div>
      </div>
      <SaveBar dirty={dirty} onSave={save} onReset={reset} />
    </>
  );
}
