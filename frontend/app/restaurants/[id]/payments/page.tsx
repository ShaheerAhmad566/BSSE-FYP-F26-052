"use client";
import { useStore } from "../../../_lib/store";
import { useCurrentRestaurant } from "../_hooks";
import { useDraft } from "../../../_lib/hooks";
import { Field, FieldError, Input, SaveBar, ToggleRow, useToast } from "../../../_components/ui";
import { first, RX, useValidation, v } from "../../../_lib/validate";

export default function PaymentsTab() {
  const { update } = useStore();
  const { r } = useCurrentRestaurant();
  const toast = useToast();
  const { draft: d, set, dirty, reset, commit } = useDraft(r.payments);
  const vd = useValidation(d, (x) => ({
    methods: !(x.cash || x.card || x.payAtTable || x.jazzcash || x.easypaisa || x.cod) ? "Enable at least one payment method" : "",
    jazzcashNumber: first(x.jazzcash ? v.required(x.jazzcashNumber, "JazzCash number") : "", x.jazzcashNumber && !RX.pkMobile.test(x.jazzcashNumber.trim()) ? "Enter a valid mobile number (e.g. 0300-1234567)" : ""),
    easypaisaNumber: first(x.easypaisa ? v.required(x.easypaisaNumber, "EasyPaisa number") : "", x.easypaisaNumber && !RX.pkMobile.test(x.easypaisaNumber.trim()) ? "Enter a valid mobile number (e.g. 0300-1234567)" : ""),
    iban: x.iban && !/^PK\d{2}[A-Z]{4}\d{16}$/i.test(x.iban.replace(/\s/g, "")) ? "Enter a valid Pakistani IBAN (PK + 22 characters)" : "",
  }));
  const save = () => {
    if (!vd.validate()) return toast("Please fix the highlighted fields", "error");
    update("restaurants", r.id, { payments: d, features: { ...r.features, cashPayment: d.cash, cardPayment: d.card, onlinePayment: d.jazzcash || d.easypaisa, cod: d.cod } }, { action: "Updated payment methods", target: r.name, module: "Payments" });
    commit();
    toast("Payment settings save");
  };
  return (
    <>
      <div className="card">
        <div className="card-head"><div><div className="card-title">Payment Methods</div><div className="card-sub">How customers can pay</div></div></div>
        <FieldError error={vd.errors.methods} />
        <div className="grid g3" style={{ gap: 8 }}>
          <ToggleRow title="Cash" desc="Cash at the counter or table" checked={d.cash} onChange={(v) => set("cash", v)} />
          <ToggleRow title="Card (swipe/tap)" desc="Card machine at the table" checked={d.card} onChange={(v) => set("card", v)} />
          <ToggleRow title="Pay at table" desc="Customer pays the bill from the QR app" checked={d.payAtTable} onChange={(v) => set("payAtTable", v)} />
          <ToggleRow title="JazzCash" desc="Mobile wallet" checked={d.jazzcash} onChange={(v) => set("jazzcash", v)} />
          <ToggleRow title="EasyPaisa" desc="Mobile wallet" checked={d.easypaisa} onChange={(v) => set("easypaisa", v)} />
          <ToggleRow title="Cash on Delivery" desc="For delivery orders" checked={d.cod} onChange={(v) => set("cod", v)} />
        </div>
      </div>
      <div className="card">
        <div className="card-head"><div className="card-title">Account Details</div></div>
        <div className="form-grid">
          <Field label="JazzCash number" required={d.jazzcash} error={vd.errors.jazzcashNumber}><Input value={d.jazzcashNumber} onChange={(v) => set("jazzcashNumber", v)} placeholder="03xx-xxxxxxx" /></Field>
          <Field label="EasyPaisa number" required={d.easypaisa} error={vd.errors.easypaisaNumber}><Input value={d.easypaisaNumber} onChange={(v) => set("easypaisaNumber", v)} placeholder="03xx-xxxxxxx" /></Field>
          <Field label="Bank name"><Input value={d.bankName} onChange={(v) => set("bankName", v)} /></Field>
          <Field label="Account title"><Input value={d.accountTitle} onChange={(v) => set("accountTitle", v)} /></Field>
          <Field label="IBAN" full error={vd.errors.iban}><Input value={d.iban} onChange={(v) => set("iban", v)} placeholder="PK00XXXX0000000000000000" /></Field>
        </div>
      </div>
      <SaveBar dirty={dirty} onSave={save} onReset={reset} />
    </>
  );
}
