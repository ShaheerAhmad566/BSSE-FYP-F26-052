"use client";
import { Field, FieldError, ImageUpload, Input, NumberInput, Select, Textarea } from "../../../_components/ui";
import ThemePreview from "../../../_components/restaurant/ThemePreview";
import { useStore } from "../../../_lib/store";
import { FONTS } from "../../../_lib/features";
import { cx, slugify } from "../../../_lib/utils";
import type { StepProps } from "./types";

export default function StepBranding({ s, set, errors }: StepProps) {
  const { db } = useStore();
  const theme = db.themes.find((t) => t.id === s.themeId) ?? db.themes[0];
  return (
    <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr) 290px" }}>
      <div className="flex col gap16">
        <div className="form-grid">
          <Field label="Logo"><ImageUpload kind="logo" value={s.logo} onChange={(v) => set("logo", v)} label="Upload logo" /></Field>
          <Field label="Cover banner"><ImageUpload kind="cover" value={s.cover} onChange={(v) => set("cover", v)} label="Upload cover banner" /></Field>
          <Field label="Subdomain" required error={errors.slug} help={`${s.slug || "restaurant"}.${db.settings.website}`}><Input value={s.slug} onChange={(v) => set("slug", slugify(v))} /></Field>
          <Field label="Tagline"><Input value={s.tagline} onChange={(v) => set("tagline", v)} placeholder="Taste of Punjab" /></Field>
          <Field label="Font"><Select value={s.font} onChange={(v) => set("font", v)} options={FONTS.map((f) => ({ value: f, label: f }))} /></Field>
          <Field label="Founded year" error={errors.foundedYear}><NumberInput value={s.foundedYear} onChange={(v) => set("foundedYear", v)} /></Field>
          <Field label="Restaurant history / story" full help="Shown on the customer QR screen"><Textarea value={s.story} onChange={(v) => set("story", v)} /></Field>
        </div>
        <div>
          <div className="label mb8">Select theme (customer QR menu)</div>
          <FieldError error={errors.themeId} />
          <div className="grid g4" style={{ gap: 10 }}>
            {db.themes.map((t) => (
              <button type="button" key={t.id} className={cx("theme-card", s.themeId === t.id && "on")} onClick={() => { set("themeId", t.id); set("font", t.font); }}>
                <div className="swatches"><span style={{ background: t.primary }} /><span style={{ background: t.accent }} /><span style={{ background: t.background }} /></div>
                <div style={{ padding: "6px 8px" }} className="tiny semi">{t.name}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div><div className="label mb8">Live preview</div><ThemePreview theme={{ ...theme, font: s.font }} name={s.name} logo={s.logo} cover={s.cover} tagline={s.tagline} /></div>
    </div>
  );
}
