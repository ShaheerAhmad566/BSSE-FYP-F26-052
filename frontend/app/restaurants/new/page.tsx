"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "../../_lib/store";
import { Button, Icon, PageHeader, useToast } from "../../_components/ui";
import { DEFAULT_PERMISSIONS } from "../../_lib/features";
import { defaultPayments, defaultPos, featuresFromPreset } from "../../_lib/seed";
import { cx, uid } from "../../_lib/utils";
import { clean, first, v, type Errors } from "../../_lib/validate";
import type { DB, Restaurant, RoleKey } from "../../_lib/types";
import type { WizardState } from "./_steps/types";
import StepInfo from "./_steps/StepInfo";
import StepBranding from "./_steps/StepBranding";
import StepSeating from "./_steps/StepSeating";
import StepMenu from "./_steps/StepMenu";
import StepFeatures from "./_steps/StepFeatures";
import StepStaff from "./_steps/StepStaff";
import StepPlan from "./_steps/StepPlan";
import StepReview from "./_steps/StepReview";

const STEPS = [
  { label: "Basic Info", icon: "store", C: StepInfo },
  { label: "Branding", icon: "palette", C: StepBranding },
  { label: "Tables & Seating", icon: "table", C: StepSeating },
  { label: "Menu", icon: "food", C: StepMenu },
  { label: "Features", icon: "toggle", C: StepFeatures },
  { label: "Staff", icon: "users", C: StepStaff },
  { label: "Plan & Agreement", icon: "fileSign", C: StepPlan },
  { label: "Review & Launch", icon: "rocket", C: StepReview },
];

export default function NewRestaurantPage() {
  const { db, mutate } = useStore();
  const router = useRouter();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [s, setS] = useState<WizardState>(() => ({
    name: "", owner: "", email: "", phone: "", city: "Dera Ghazi Khan", address: "", cuisine: "Fast Food", openingTime: "12:00", closingTime: "23:59",
    slug: "", tagline: "", logo: "", cover: "", themeId: db.themes[0]?.id ?? "", font: db.themes[0]?.font ?? "Poppins", story: "", foundedYear: 2020,
    areas: [{ name: "Main Hall", tables: 8, capacity: 4 }, { name: "Family Hall", tables: 4, capacity: 6 }],
    menuMode: "custom", templateId: "", menu: [{ name: "Main Course", items: [{ name: "", price: 0, description: "", isVeg: false, image: "" }] }],
    preset: "standard", features: featuresFromPreset("standard"),
    staff: [{ name: "", email: "", phone: "", role: "cashier", pin: "1111" }, { name: "", email: "", phone: "", role: "kitchen", pin: "2222" }],
    planId: "plan_free", agreementStatus: "draft", freeUse: true, agreementMonths: 12, launchStatus: "onboarding",
  }));
  const set: <K extends keyof WizardState>(k: K, v: WizardState[K]) => void = (k, v) => setS((o) => ({ ...o, [k]: v }));

  const [tried, setTried] = useState<Set<number>>(new Set());

  // har step ke field-level errors (key = field naam, lists ke liye "areas.0.name")
  const validate = (i: number, st: WizardState = s): Errors => {
    const e: Record<string, string> = {};
    if (i === 0) {
      e.name = first(v.required(st.name, "Restaurant name"), v.minLen(st.name, 2, "Restaurant name"), v.maxLen(st.name, 80, "Restaurant name"));
      e.owner = first(v.required(st.owner, "Owner name"), v.minLen(st.owner, 2, "Owner name"));
      e.phone = first(v.required(st.phone, "Phone"), v.phone(st.phone));
      e.email = v.email(st.email);
      e.closingTime = st.openingTime && st.openingTime === st.closingTime ? "Closing time must be different from opening time" : "";
    }
    if (i === 1) {
      e.slug = first(v.required(st.slug, "Subdomain"), v.slug(st.slug), db.restaurants.some((r) => r.slug === st.slug) ? "This subdomain is already in use" : "");
      e.foundedYear = v.range(st.foundedYear, 1900, new Date().getFullYear(), "Founded year");
      e.themeId = v.required(st.themeId, "Theme");
    }
    if (i === 2) {
      if (!st.areas.length) e.areas = "Add at least one seating area";
      const seen = new Set<string>();
      st.areas.forEach((a, j) => {
        const key = a.name.trim().toLowerCase();
        e[`areas.${j}.name`] = first(v.required(a.name, "Area name"), seen.has(key) ? "Area names must be unique" : "");
        seen.add(key);
        e[`areas.${j}.tables`] = v.range(a.tables, 1, 200, "Tables");
        e[`areas.${j}.capacity`] = v.range(a.capacity, 1, 50, "Seats");
      });
    }
    if (i === 3 && st.menuMode !== "blank") {
      if (st.menuMode === "template" && !st.templateId) e.templateId = "Select a menu template";
      const dishes = st.menu.reduce((a, c) => a + c.items.length, 0);
      if (!st.menu.length || !dishes) e.menu = "Add at least one dish, or choose \"Skip for now\"";
      const cats = new Set<string>();
      st.menu.forEach((c, ci) => {
        const ck = c.name.trim().toLowerCase();
        e[`menu.${ci}.name`] = first(v.required(c.name, "Category name"), v.minLen(c.name, 2, "Category name"), cats.has(ck) ? "Category names must be unique" : "");
        cats.add(ck);
        if (!c.items.length) e[`menu.${ci}.items`] = "Add at least one dish to this category or remove it";
        const names = new Set<string>();
        c.items.forEach((it, ii) => {
          const nk = it.name.trim().toLowerCase();
          e[`menu.${ci}.${ii}.name`] = first(v.required(it.name, "Dish name"), v.minLen(it.name, 2, "Dish name"), names.has(nk) ? "This dish is already in this category" : "");
          names.add(nk);
          e[`menu.${ci}.${ii}.price`] = !Number.isFinite(it.price) || it.price <= 0 ? "Price must be greater than 0" : it.price > 1000000 ? "Price is too high" : "";
        });
      });
    }
    if (i === 4 && !Object.values(st.features).some(Boolean)) e.features = "Enable at least one feature";
    if (i === 5) {
      const pins = new Set<string>(["0000"]);
      st.staff.forEach((m, j) => {
        const used = m.name.trim() || m.email.trim() || m.phone.trim();
        if (!used) return; // khaali row ignore
        e[`staff.${j}.name`] = first(v.required(m.name, "Name"), v.minLen(m.name, 2, "Name"));
        e[`staff.${j}.email`] = v.email(m.email);
        e[`staff.${j}.phone`] = v.phone(m.phone);
        e[`staff.${j}.pin`] = first(v.required(m.pin, "PIN"), v.pin(m.pin), pins.has(m.pin) ? "PIN already used by another staff member" : "");
        pins.add(m.pin);
      });
    }
    if (i === 6) {
      e.planId = v.required(st.planId, "Plan");
      e.agreementMonths = v.range(st.agreementMonths, 1, 60, "Agreement duration");
    }
    return clean(e);
  };
  // jin steps pe user Next daba chuka hai, un ke errors live dikhao (sahi karte hi gayab)
  const errors: Errors = Object.assign({}, ...[...tried].map((i) => validate(i)));
  const showStep = (i: number) => {
    setTried((t) => new Set(t).add(i));
    return Object.keys(validate(i)).length === 0;
  };
  const next = () => {
    if (!showStep(step)) return toast("Please fix the highlighted fields", "error");
    setStep((x) => Math.min(STEPS.length - 1, x + 1));
  };

  const launch = () => {
    for (let i = 0; i < STEPS.length; i++) { if (!showStep(i)) { setStep(i); return toast("Please fix the highlighted fields", "error"); } }
    const id = uid("r");
    const now = new Date();
    const restaurant: Restaurant = {
      id, name: s.name.trim(), slug: s.slug || id, tagline: s.tagline, owner: s.owner, email: s.email, phone: s.phone, city: s.city, address: s.address, cuisine: s.cuisine,
      status: s.launchStatus, planId: s.planId, themeId: s.themeId, panelThemeId: "th_coral", font: s.font, logo: s.logo, cover: s.cover, story: s.story, foundedYear: s.foundedYear,
      openingTime: s.openingTime, closingTime: s.closingTime, areas: s.areas.map((a) => a.name), createdAt: now.toISOString(), features: s.features,
      permissions: JSON.parse(JSON.stringify(DEFAULT_PERMISSIONS)) as Record<RoleKey, string[]>, pos: { ...defaultPos(), taxPercent: db.settings.defaultTax, serviceCharge: db.settings.defaultServiceCharge },
      payments: defaultPayments(true), brandingDone: true, featuresDone: true,
    };
    let n = 0;
    const tables = s.areas.flatMap((a) => Array.from({ length: a.tables }, () => ({ id: uid("tbl"), restaurantId: id, number: `T-${String(++n).padStart(2, "0")}`, area: a.name, capacity: a.capacity, status: "free" as const })));
    const staff = [{ name: s.owner, email: s.email, phone: s.phone, role: "owner" as RoleKey, pin: "0000" }, ...s.staff.filter((x) => x.name.trim())]
      .map((m) => ({ id: uid("stf"), restaurantId: id, ...m, active: true, joinedAt: now.toISOString() }));
    const end = new Date(now); end.setMonth(end.getMonth() + s.agreementMonths);
    mutate((d: DB) => {
      let out: DB = {
        ...d, restaurants: [restaurant, ...d.restaurants], tables: [...tables, ...d.tables], staff: [...staff, ...d.staff],
        agreements: [{ id: uid("agr"), restaurantId: id, title: "Restaurant Collaboration & Software Use Agreement", version: "v2", startDate: now.toISOString().slice(0, 10), endDate: end.toISOString().slice(0, 10), status: s.agreementStatus, signedBy: s.agreementStatus === "signed" ? s.owner : "", fileName: "", freeUse: s.freeUse }, ...d.agreements],
        notifications: [{ id: uid("nt"), title: "New restaurant added", message: `${restaurant.name} (${s.launchStatus})`, type: "success", read: false, createdAt: now.toISOString(), link: `/restaurants/${id}` }, ...d.notifications],
      };
      if (s.menuMode !== "blank") {
        const cats = s.menu.map((c, i) => ({ id: uid("cat"), restaurantId: id, name: c.name.trim(), sort: i + 1, active: true }));
        const items = s.menu.flatMap((c, i) => c.items.map((it) => ({
          id: uid("itm"), restaurantId: id, categoryId: cats[i].id, name: it.name.trim(), description: it.description.trim(), price: it.price, image: it.image,
          available: true, variants: "", addons: "", prepTime: 15, isVeg: it.isVeg, popular: false,
        })));
        out = { ...out, categories: [...cats, ...out.categories], items: [...items, ...out.items] };
      }
      return out;
    }, { action: "Added restaurant", target: restaurant.name, module: "Restaurants" });
    toast(`${restaurant.name} is ready!`);
    router.push(`/restaurants/${id}`);
  };

  const Cur = STEPS[step].C;
  return (
    <>
      <PageHeader title="Onboard a New Restaurant" subtitle="Customize the system for the restaurant's requirements at each step"
        crumbs={[{ label: "Restaurants", href: "/restaurants" }, { label: "Add Restaurant" }]} />
      <div className="steps">
        {STEPS.map((st, i) => (
          <button key={st.label} type="button" className={cx("step", i === step && "on", i < step && "done")} onClick={() => { if (i <= step) setStep(i); else if (showStep(step)) setStep(i); else toast("Please fix the highlighted fields", "error"); }}>
            <span className="n">{i < step ? <Icon name="check" size={13} stroke={3} /> : i + 1}</span>{st.label}
          </button>
        ))}
      </div>
      <div className="card">
        <div className="card-head">
          <div className="flex center gap12"><span className="stat-icon"><Icon name={STEPS[step].icon} /></span><div><div className="card-title">{STEPS[step].label}</div><div className="card-sub">Step {step + 1} of {STEPS.length}</div></div></div>
        </div>
        <Cur s={s} set={set} errors={errors} />
        <div className="divider" />
        <div className="flex between">
          <Button variant="ghost" icon="arrowLeft" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
          <div className="flex gap8">
            <Button variant="ghost" onClick={() => router.push("/restaurants")}>Cancel</Button>
            {step < STEPS.length - 1 ? <Button onClick={next}>Next <Icon name="arrowRight" size={15} /></Button> : <Button icon="rocket" onClick={launch}>Launch Restaurant</Button>}
          </div>
        </div>
      </div>
    </>
  );
}
