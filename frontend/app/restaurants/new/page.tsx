"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "../../_lib/store";
import { Button, Icon, PageHeader, useToast } from "../../_components/ui";
import { DEFAULT_PERMISSIONS } from "../../_lib/features";
import { defaultPayments, defaultPos, featuresFromPreset } from "../../_lib/seed";
import { applyTemplate } from "../../_lib/actions";
import { cx, uid } from "../../_lib/utils";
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
    menuMode: "template", templateId: db.templates[0]?.id ?? "",
    preset: "standard", features: featuresFromPreset("standard"),
    staff: [{ name: "", email: "", phone: "", role: "cashier", pin: "1111" }, { name: "", email: "", phone: "", role: "kitchen", pin: "2222" }],
    planId: "plan_free", agreementStatus: "draft", freeUse: true, agreementMonths: 12, launchStatus: "onboarding",
  }));
  const set: <K extends keyof WizardState>(k: K, v: WizardState[K]) => void = (k, v) => setS((o) => ({ ...o, [k]: v }));

  const validate = (i: number): string | null => {
    if (i === 0) {
      if (!s.name.trim()) return "Restaurant ka naam zaroori hai";
      if (!s.owner.trim()) return "Owner ka naam zaroori hai";
      if (!s.phone.trim()) return "Phone zaroori hai";
    }
    if (i === 1 && db.restaurants.some((r) => r.slug === s.slug)) return "Yeh subdomain pehle se use ho raha hai";
    return null;
  };
  const next = () => { const e = validate(step); if (e) return toast(e, "error"); setStep((x) => Math.min(STEPS.length - 1, x + 1)); };

  const launch = () => {
    for (let i = 0; i < STEPS.length; i++) { const e = validate(i); if (e) { setStep(i); return toast(e, "error"); } }
    const id = uid("r");
    const now = new Date();
    const restaurant: Restaurant = {
      id, name: s.name.trim(), slug: s.slug || id, tagline: s.tagline, owner: s.owner, email: s.email, phone: s.phone, city: s.city, address: s.address, cuisine: s.cuisine,
      status: s.launchStatus, planId: s.planId, themeId: s.themeId, font: s.font, logo: s.logo, cover: s.cover, story: s.story, foundedYear: s.foundedYear,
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
        notifications: [{ id: uid("nt"), title: "Naya restaurant add hua", message: `${restaurant.name} (${s.launchStatus})`, type: "success", read: false, createdAt: now.toISOString(), link: `/restaurants/${id}` }, ...d.notifications],
      };
      if (s.menuMode === "template" && s.templateId) out = applyTemplate(out, id, s.templateId, true);
      return out;
    }, { action: "Restaurant add kiya", target: restaurant.name, module: "Restaurants" });
    toast(`${restaurant.name} ka system tayyar ho gaya!`);
    router.push(`/restaurants/${id}`);
  };

  const Cur = STEPS[step].C;
  return (
    <>
      <PageHeader title="Naya Restaurant Onboard Karein" subtitle="Har step mein restaurant ki requirements ke mutabiq system customize karein"
        crumbs={[{ label: "Restaurants", href: "/restaurants" }, { label: "Add Restaurant" }]} />
      <div className="steps">
        {STEPS.map((st, i) => (
          <button key={st.label} type="button" className={cx("step", i === step && "on", i < step && "done")} onClick={() => (i <= step || !validate(step)) && setStep(i)}>
            <span className="n">{i < step ? <Icon name="check" size={13} stroke={3} /> : i + 1}</span>{st.label}
          </button>
        ))}
      </div>
      <div className="card">
        <div className="card-head">
          <div className="flex center gap12"><span className="stat-icon"><Icon name={STEPS[step].icon} /></span><div><div className="card-title">{STEPS[step].label}</div><div className="card-sub">Step {step + 1} of {STEPS.length}</div></div></div>
        </div>
        <Cur s={s} set={set} />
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
