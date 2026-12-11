"use client";
import { Fragment, type ReactNode } from "react";
import { Badge, Seg } from "../../../_components/ui";
import ThemePreview from "../../../_components/restaurant/ThemePreview";
import { useStore } from "../../../_lib/store";
import type { StepProps } from "./types";

export default function StepReview({ s, set }: StepProps) {
  const { db } = useStore();
  const theme = db.themes.find((t) => t.id === s.themeId) ?? db.themes[0];
  const tpl = db.templates.find((t) => t.id === s.templateId);
  const rows: [string, ReactNode][] = [
    ["Restaurant", <b key="n">{s.name}</b>],
    ["Owner", `${s.owner} • ${s.phone}`],
    ["City", `${s.city} — ${s.address}`],
    ["Cuisine", s.cuisine],
    ["Subdomain", `${s.slug}.${db.settings.website}`],
    ["Theme", theme.name],
    ["Tables", `${s.areas.reduce((a, x) => a + x.tables, 0)} tables, ${s.areas.length} areas`],
    ["Menu", s.menuMode === "blank" ? "Empty (add later)" : `${s.menu.length} categories • ${s.menu.reduce((a, c) => a + c.items.length, 0)} dishes${s.menuMode === "template" && tpl ? ` (from ${tpl.name})` : ""}`],
    ["Features", `${Object.values(s.features).filter(Boolean).length} features on`],
    ["Staff", `Owner + ${s.staff.filter((x) => x.name).length} staff`],
    ["Plan", db.plans.find((p) => p.id === s.planId)?.name],
    ["Agreement", <Badge key="a" status={s.agreementStatus} />],
  ];
  return (
    <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr) 290px" }}>
      <div className="flex col gap16">
        <dl className="kv">{rows.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}</dl>
        <div>
          <div className="label mb8">Launch status</div>
          <Seg value={s.launchStatus} onChange={(v) => set("launchStatus", v)} items={[{ value: "onboarding", label: "Onboarding" }, { value: "testing", label: "Testing" }, { value: "live", label: "Live" }]} />
        </div>
      </div>
      <ThemePreview theme={{ ...theme, font: s.font }} name={s.name} logo={s.logo} cover={s.cover} tagline={s.tagline} items={tpl?.categories.flatMap((c) => c.items)} />
    </div>
  );
}
