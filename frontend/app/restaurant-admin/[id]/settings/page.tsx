"use client";
import { useStore } from "@/app/_lib/store";
import { useDraft } from "@/app/_lib/hooks";
import { first, useValidation, v } from "@/app/_lib/validate";
import { Field, Input, SaveBar, Select, useToast } from "@/app/_components/ui";
import { CITIES, CUISINES } from "@/app/_lib/features";
import { useRA } from "../../_components/context";

// Owner apni maloomat badal sakta hai (status / plan / subdomain sirf DineFlow badalta hai)
export default function RAProfileSettings() {
  const { update } = useStore();
  const { restaurant: r } = useRA();
  const toast = useToast();
  const { draft: d, set, dirty, reset, commit } = useDraft({ name: r.name, tagline: r.tagline, owner: r.owner, email: r.email, phone: r.phone, city: r.city, address: r.address, cuisine: r.cuisine, openingTime: r.openingTime, closingTime: r.closingTime });
  const vd = useValidation(d, (x) => ({
    name: first(v.required(x.name, "Restaurant name"), v.minLen(x.name, 2, "Restaurant name")),
    owner: first(v.required(x.owner, "Owner name"), v.minLen(x.owner, 2, "Owner name")),
    phone: first(v.required(x.phone, "Phone"), v.phone(x.phone)),
    email: v.email(x.email),
    closingTime: x.openingTime && x.openingTime === x.closingTime ? "Closing time must be different from opening time" : "",
  }));
  return (
    <>
      <div className="card">
        <div className="card-head"><div className="card-title">Restaurant Profile</div></div>
        <div className="form-grid">
          <Field label="Restaurant name" required error={vd.errors.name}><Input value={d.name} onChange={(v) => set("name", v)} /></Field>
          <Field label="Tagline"><Input value={d.tagline} onChange={(v) => set("tagline", v)} /></Field>
          <Field label="Owner" required error={vd.errors.owner}><Input value={d.owner} onChange={(v) => set("owner", v)} /></Field>
          <Field label="Phone" required error={vd.errors.phone}><Input value={d.phone} onChange={(v) => set("phone", v)} /></Field>
          <Field label="Email" error={vd.errors.email}><Input type="email" value={d.email} onChange={(v) => set("email", v)} /></Field>
          <Field label="Cuisine"><Select value={d.cuisine} onChange={(v) => set("cuisine", v)} options={CUISINES.map((c) => ({ value: c, label: c }))} /></Field>
          <Field label="City"><Select value={d.city} onChange={(v) => set("city", v)} options={CITIES.map((c) => ({ value: c, label: c }))} /></Field>
          <Field label="Address"><Input value={d.address} onChange={(v) => set("address", v)} /></Field>
          <Field label="Opening time"><Input type="time" value={d.openingTime} onChange={(v) => set("openingTime", v)} /></Field>
          <Field label="Closing time" error={vd.errors.closingTime}><Input type="time" value={d.closingTime} onChange={(v) => set("closingTime", v)} /></Field>
        </div>
        <div className="tiny muted mt12">Subdomain: <b>{r.slug}</b> • Status and plan are managed by the DineFlow team.</div>
      </div>
      <SaveBar dirty={dirty} onReset={reset} onSave={() => {
        if (!vd.validate()) return toast("Please fix the highlighted fields", "error");
        update("restaurants", r.id, d, { action: "Profile update (owner)", target: d.name, module: "Restaurant Panel" }); commit(); toast("Profile saved");
      }} />
    </>
  );
}
