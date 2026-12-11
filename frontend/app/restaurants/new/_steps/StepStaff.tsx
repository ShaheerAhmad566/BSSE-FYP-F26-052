"use client";
import { Button, Field, IconAction, Input, Select } from "../../../_components/ui";
import { ROLES } from "../../../_lib/features";
import type { RoleKey } from "../../../_lib/types";
import type { StepProps, WizardStaff } from "./types";

export default function StepStaff({ s, set, errors }: StepProps) {
  const upd = (i: number, patch: Partial<WizardStaff>) => set("staff", s.staff.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <div className="flex col gap12">
      <p className="small muted">The owner&apos;s account is created automatically. Add cashier, kitchen, waiter and other staff below.</p>
      <div className="inner flex center gap12">
        <span className="badge purple">Owner</span><b>{s.owner || "—"}</b><span className="muted small">{s.email || s.phone}</span>
      </div>
      {s.staff.map((m, i) => (
        <div key={i} className="inner grid" style={{ gridTemplateColumns: "1.4fr 1.4fr 1fr 1fr 0.7fr auto", gap: 10, alignItems: "start" }}>
          <Field label="Name" error={errors[`staff.${i}.name`]}><Input value={m.name} onChange={(v) => upd(i, { name: v })} /></Field>
          <Field label="Email" error={errors[`staff.${i}.email`]}><Input value={m.email} onChange={(v) => upd(i, { email: v })} /></Field>
          <Field label="Phone" error={errors[`staff.${i}.phone`]}><Input value={m.phone} onChange={(v) => upd(i, { phone: v })} /></Field>
          <Field label="Role"><Select value={m.role} onChange={(v) => upd(i, { role: v as RoleKey })} options={ROLES.filter((r) => r.key !== "owner").map((r) => ({ value: r.key, label: r.label }))} /></Field>
          <Field label="PIN" error={errors[`staff.${i}.pin`]}><Input value={m.pin} onChange={(v) => upd(i, { pin: v.replace(/\D/g, "").slice(0, 4) })} /></Field>
          <IconAction icon="trash" title="Remove" danger onClick={() => set("staff", s.staff.filter((_, j) => j !== i))} />
        </div>
      ))}
      <div><Button variant="outline" icon="plus" onClick={() => set("staff", [...s.staff, { name: "", email: "", phone: "", role: "cashier", pin: String(1000 + s.staff.length * 11) }])}>Add staff</Button></div>
    </div>
  );
}
