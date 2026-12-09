"use client";
import { useStore } from "../../../_lib/store";
import { useCurrentRestaurant } from "../_hooks";
import { useDraft } from "../../../_lib/hooks";
import { Field, Input, SaveBar, ToggleRow, useToast } from "../../../_components/ui";

export default function PaymentsTab() {
  const { update } = useStore();
  const { r } = useCurrentRestaurant();
  const toast = useToast();
  const { draft: d, set, dirty, reset, commit } = useDraft(r.payments);
  const save = () => {
    if (d.jazzcash && !d.jazzcashNumber) return toast("JazzCash number likhein", "error");
    if (d.easypaisa && !d.easypaisaNumber) return toast("EasyPaisa number likhein", "error");
    update("restaurants", r.id, { payments: d, features: { ...r.features, cashPayment: d.cash, cardPayment: d.card, onlinePayment: d.jazzcash || d.easypaisa, cod: d.cod } }, { action: "Payment methods update kiye", target: r.name, module: "Payments" });
    commit();
    toast("Payment settings save");
  };
  return (
    <>
      <div className="card">
        <div className="card-head"><div><div className="card-title">Payment Methods</div><div className="card-sub">Customer kin tareeqon se pay kar sakta hai</div></div></div>
        <div className="grid g3" style={{ gap: 8 }}>
          <ToggleRow title="Cash" desc="Counter ya table pe cash" checked={d.cash} onChange={(v) => set("cash", v)} />
          <ToggleRow title="Card (swipe/tap)" desc="Table pe card machine" checked={d.card} onChange={(v) => set("card", v)} />
          <ToggleRow title="Pay at table" desc="Customer QR se bill pay kare" checked={d.payAtTable} onChange={(v) => set("payAtTable", v)} />
          <ToggleRow title="JazzCash" desc="Mobile wallet" checked={d.jazzcash} onChange={(v) => set("jazzcash", v)} />
          <ToggleRow title="EasyPaisa" desc="Mobile wallet" checked={d.easypaisa} onChange={(v) => set("easypaisa", v)} />
          <ToggleRow title="Cash on Delivery" desc="Delivery orders ke liye" checked={d.cod} onChange={(v) => set("cod", v)} />
        </div>
      </div>
      <div className="card">
        <div className="card-head"><div className="card-title">Account Details</div></div>
        <div className="form-grid">
          <Field label="JazzCash number"><Input value={d.jazzcashNumber} onChange={(v) => set("jazzcashNumber", v)} placeholder="03xx-xxxxxxx" /></Field>
          <Field label="EasyPaisa number"><Input value={d.easypaisaNumber} onChange={(v) => set("easypaisaNumber", v)} placeholder="03xx-xxxxxxx" /></Field>
          <Field label="Bank name"><Input value={d.bankName} onChange={(v) => set("bankName", v)} /></Field>
          <Field label="Account title"><Input value={d.accountTitle} onChange={(v) => set("accountTitle", v)} /></Field>
          <Field label="IBAN" full><Input value={d.iban} onChange={(v) => set("iban", v)} placeholder="PK00XXXX0000000000000000" /></Field>
        </div>
      </div>
      <SaveBar dirty={dirty} onSave={save} onReset={reset} />
    </>
  );
}
