"use client";
import { useStore } from "../../../_lib/store";
import { useCurrentRestaurant } from "../_hooks";
import { useDraft } from "../../../_lib/hooks";
import { Field, Input, NumberInput, SaveBar, Select, Textarea, useToast } from "../../../_components/ui";
import { CITIES, CUISINES } from "../../../_lib/features";
import { opts } from "../../../_components/data/helpers";
import { slugify } from "../../../_lib/utils";
import type { RestaurantStatus } from "../../../_lib/types";
import { first, useValidation, v } from "../../../_lib/validate";

export default function ProfileTab() {
  const { db, update } = useStore();
  const { r } = useCurrentRestaurant();
  const toast = useToast();
  const { draft: d, set, dirty, reset, commit } = useDraft({
    name: r.name, slug: r.slug, tagline: r.tagline, owner: r.owner, email: r.email, phone: r.phone, city: r.city, address: r.address,
    cuisine: r.cuisine, openingTime: r.openingTime, closingTime: r.closingTime, foundedYear: r.foundedYear, story: r.story, status: r.status, planId: r.planId,
  });
  const vd = useValidation(d, (x) => ({
    name: first(v.required(x.name, "Restaurant name"), v.minLen(x.name, 2, "Restaurant name")),
    slug: first(v.required(x.slug, "Subdomain"), v.slug(x.slug), db.restaurants.some((o) => o.slug === x.slug && o.id !== r.id) ? "This subdomain is already in use" : ""),
    owner: first(v.required(x.owner, "Owner name"), v.minLen(x.owner, 2, "Owner name")),
    phone: first(v.required(x.phone, "Phone"), v.phone(x.phone)),
    email: v.email(x.email),
    closingTime: x.openingTime && x.openingTime === x.closingTime ? "Closing time must be different from opening time" : "",
    foundedYear: v.range(x.foundedYear, 1900, new Date().getFullYear(), "Founded year"),
  }));
  const save = () => {
    if (!vd.validate()) return toast("Please fix the highlighted fields", "error");
    update("restaurants", r.id, d, { action: "Updated profile", target: d.name, module: "Restaurants" });
    commit();
    toast("Profile saved");
  };
  return (
    <>
      <div className="card">
        <div className="card-head"><div className="card-title">Restaurant Profile</div></div>
        <div className="form-grid">
          <Field label="Name" required error={vd.errors.name}><Input value={d.name} onChange={(v) => set("name", v)} /></Field>
          <Field label="Subdomain" required error={vd.errors.slug} help={`${d.slug}.${db.settings.website}`}><Input value={d.slug} onChange={(v) => set("slug", slugify(v))} /></Field>
          <Field label="Tagline"><Input value={d.tagline} onChange={(v) => set("tagline", v)} /></Field>
          <Field label="Cuisine"><Select value={d.cuisine} onChange={(v) => set("cuisine", v)} options={CUISINES.map((c) => ({ value: c, label: c }))} /></Field>
          <Field label="Owner" required error={vd.errors.owner}><Input value={d.owner} onChange={(v) => set("owner", v)} /></Field>
          <Field label="Phone" required error={vd.errors.phone}><Input value={d.phone} onChange={(v) => set("phone", v)} /></Field>
          <Field label="Email" error={vd.errors.email}><Input type="email" value={d.email} onChange={(v) => set("email", v)} /></Field>
          <Field label="City"><Select value={d.city} onChange={(v) => set("city", v)} options={CITIES.map((c) => ({ value: c, label: c }))} /></Field>
          <Field label="Address" full><Input value={d.address} onChange={(v) => set("address", v)} /></Field>
          <Field label="Opening time"><Input type="time" value={d.openingTime} onChange={(v) => set("openingTime", v)} /></Field>
          <Field label="Closing time" error={vd.errors.closingTime}><Input type="time" value={d.closingTime} onChange={(v) => set("closingTime", v)} /></Field>
          <Field label="Status"><Select value={d.status} onChange={(v) => set("status", v as RestaurantStatus)} options={opts(["onboarding", "testing", "live", "suspended"])} /></Field>
          <Field label="Plan"><Select value={d.planId} onChange={(v) => set("planId", v)} options={db.plans.map((p) => ({ value: p.id, label: p.name }))} /></Field>
          <Field label="Founded year" error={vd.errors.foundedYear}><NumberInput value={d.foundedYear} onChange={(v) => set("foundedYear", v)} /></Field>
          <Field label="Restaurant history / story" full help="Shown in 'Our Story' on the customer QR screen"><Textarea rows={5} value={d.story} onChange={(v) => set("story", v)} /></Field>
        </div>
      </div>
      <SaveBar dirty={dirty} onSave={save} onReset={reset} />
    </>
  );
}
