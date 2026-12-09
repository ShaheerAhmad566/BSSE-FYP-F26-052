"use client";
import { Button, Field, IconAction, Input, NumberInput } from "../../../_components/ui";
import type { StepProps } from "./types";

export default function StepSeating({ s, set }: StepProps) {
  const total = s.areas.reduce((a, x) => a + x.tables, 0);
  const seats = s.areas.reduce((a, x) => a + x.tables * x.capacity, 0);
  const upd = (i: number, patch: Partial<StepProps["s"]["areas"][number]>) => set("areas", s.areas.map((a, j) => (j === i ? { ...a, ...patch } : a)));
  return (
    <div className="flex col gap12">
      <p className="small muted">Restaurant ke seating areas aur har area mein tables. Har table ka QR code khud ban jayega.</p>
      {s.areas.map((a, i) => (
        <div key={i} className="inner grid" style={{ gridTemplateColumns: "2fr 1fr 1fr auto", alignItems: "end", gap: 12 }}>
          <Field label="Area ka naam"><Input value={a.name} onChange={(v) => upd(i, { name: v })} /></Field>
          <Field label="Tables"><NumberInput value={a.tables} onChange={(v) => upd(i, { tables: Math.max(0, v) })} /></Field>
          <Field label="Seats / table"><NumberInput value={a.capacity} onChange={(v) => upd(i, { capacity: Math.max(1, v) })} /></Field>
          <IconAction icon="trash" title="Remove" danger onClick={() => set("areas", s.areas.filter((_, j) => j !== i))} />
        </div>
      ))}
      <div className="flex between center wrap gap8">
        <Button variant="outline" icon="plus" onClick={() => set("areas", [...s.areas, { name: `Area ${s.areas.length + 1}`, tables: 4, capacity: 4 }])}>Area add karein</Button>
        <div className="flex gap8"><span className="chip">Total tables: <b>{total}</b></span><span className="chip">Total seats: <b>{seats}</b></span></div>
      </div>
    </div>
  );
}
