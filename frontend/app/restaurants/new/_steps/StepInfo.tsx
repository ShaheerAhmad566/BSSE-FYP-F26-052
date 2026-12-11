"use client";
import { Field, Input, Select } from "../../../_components/ui";
import { CITIES, CUISINES } from "../../../_lib/features";
import { slugify } from "../../../_lib/utils";
import type { StepProps } from "./types";

export default function StepInfo({ s, set, errors }: StepProps) {
  return (
    <div className="form-grid">
      <Field label="Restaurant name" required error={errors.name}><Input value={s.name} onChange={(v) => { set("name", v); set("slug", slugify(v)); }} placeholder="e.g. Shan-e-Punjab" /></Field>
      <Field label="Cuisine type" required><Select value={s.cuisine} onChange={(v) => set("cuisine", v)} options={CUISINES.map((c) => ({ value: c, label: c }))} /></Field>
      <Field label="Owner name" required error={errors.owner}><Input value={s.owner} onChange={(v) => set("owner", v)} placeholder="e.g. Haji Aslam" /></Field>
      <Field label="Phone" required error={errors.phone}><Input value={s.phone} onChange={(v) => set("phone", v)} placeholder="0300-1234567" /></Field>
      <Field label="Email" error={errors.email}><Input type="email" value={s.email} onChange={(v) => set("email", v)} placeholder="owner@example.com" /></Field>
      <Field label="City"><Select value={s.city} onChange={(v) => set("city", v)} options={CITIES.map((c) => ({ value: c, label: c }))} /></Field>
      <Field label="Address" full><Input value={s.address} onChange={(v) => set("address", v)} /></Field>
      <Field label="Opening time"><Input type="time" value={s.openingTime} onChange={(v) => set("openingTime", v)} /></Field>
      <Field label="Closing time" error={errors.closingTime}><Input type="time" value={s.closingTime} onChange={(v) => set("closingTime", v)} /></Field>
    </div>
  );
}
