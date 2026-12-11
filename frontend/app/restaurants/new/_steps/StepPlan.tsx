"use client";
import { Field, FieldError, NumberInput, Seg, ToggleRow } from "../../../_components/ui";
import { useStore } from "../../../_lib/store";
import { cx, money } from "../../../_lib/utils";
import type { StepProps } from "./types";

export default function StepPlan({ s, set, errors }: StepProps) {
  const { db } = useStore();
  return (
    <div className="flex col gap16">
      <FieldError error={errors.planId} />
      <div className="grid g4">
        {db.plans.filter((p) => p.active).map((p) => (
          <button type="button" key={p.id} className={cx("theme-card")} style={{ padding: 16, borderColor: s.planId === p.id ? "var(--primary)" : "var(--line)" }} onClick={() => set("planId", p.id)}>
            {p.popular && <span className="badge orange mb8">Popular</span>}
            <div className="semi">{p.name}</div>
            <div className="h2 mt4">{p.price ? money(p.price, db.settings.currencySymbol) : "Free"}</div>
            <div className="tiny muted">{p.period === "free" ? "collaboration period" : `/${p.period === "monthly" ? "month" : "year"}`}</div>
            <div className="tiny muted mt8">{p.features.length} features • {p.maxTables} tables</div>
          </button>
        ))}
      </div>
      <div className="form-grid">
        <Field label="Agreement status">
          <Seg value={s.agreementStatus} onChange={(v) => set("agreementStatus", v)} items={[{ value: "draft", label: "Draft" }, { value: "sent", label: "Sent" }, { value: "signed", label: "Signed" }]} />
        </Field>
        <Field label="Agreement duration (months)" error={errors.agreementMonths}><NumberInput value={s.agreementMonths} onChange={(v) => set("agreementMonths", v)} /></Field>
        <div className="full"><ToggleRow title="Free use (collaboration)" desc="No license fee during the FYP collaboration" checked={s.freeUse} onChange={(v) => set("freeUse", v)} /></div>
      </div>
    </div>
  );
}
