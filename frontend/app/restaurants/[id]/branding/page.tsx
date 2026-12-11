"use client";
import { useStore } from "../../../_lib/store";
import { useCurrentRestaurant } from "../_hooks";
import { useDraft } from "../../../_lib/hooks";
import { Field, ImageUpload, Input, SaveBar, Select, useToast } from "../../../_components/ui";
import ThemePreview from "../../../_components/restaurant/ThemePreview";
import { FONTS } from "../../../_lib/features";
import { cx } from "../../../_lib/utils";

export default function BrandingTab() {
  const { db, update } = useStore();
  const { r } = useCurrentRestaurant();
  const toast = useToast();
  const { draft: d, set, dirty, reset, commit } = useDraft({ logo: r.logo, cover: r.cover, themeId: r.themeId, font: r.font, tagline: r.tagline });
  const theme = db.themes.find((t) => t.id === d.themeId) ?? db.themes[0];
  const save = () => {
    update("restaurants", r.id, { ...d, brandingDone: true }, { action: "Updated branding", target: `${r.name} → ${theme.name}`, module: "Branding" });
    commit();
    toast("Branding saved");
  };
  return (
    <>
      <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr) 300px" }}>
        <div className="flex col gap16">
          <div className="card">
            <div className="card-head"><div className="card-title">Logo, Cover & Font</div></div>
            <div className="form-grid">
              <Field label="Logo"><ImageUpload kind="logo" value={d.logo} onChange={(v) => set("logo", v)} label="Upload logo" /></Field>
              <Field label="Cover banner"><ImageUpload kind="cover" value={d.cover} onChange={(v) => set("cover", v)} label="Upload cover banner" /></Field>
              <Field label="Font"><Select value={d.font} onChange={(v) => set("font", v)} options={FONTS.map((f) => ({ value: f, label: f }))} /></Field>
              <Field label="Tagline"><Input value={d.tagline} onChange={(v) => set("tagline", v)} /></Field>
            </div>
          </div>
          <div className="card">
            <div className="card-head"><div><div className="card-title">Customer Theme</div><div className="card-sub">{db.themes.length} themes available — create new ones in the Themes Library</div></div></div>
            <div className="grid g4" style={{ gap: 10 }}>
              {db.themes.map((t) => (
                <button type="button" key={t.id} className={cx("theme-card", d.themeId === t.id && "on")} onClick={() => { set("themeId", t.id); set("font", t.font); }}>
                  <div className="swatches"><span style={{ background: t.primary }} /><span style={{ background: t.accent }} /><span style={{ background: t.background }} /><span style={{ background: t.text }} /></div>
                  <div style={{ padding: "7px 9px" }}><div className="tiny semi">{t.name}</div><div className="tiny muted">{t.font}{t.dark ? " • Dark" : ""}</div></div>
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="card" style={{ alignSelf: "start", position: "sticky", top: 96 }}>
          <div className="card-title mb12">Live Preview</div>
          <ThemePreview theme={{ ...theme, font: d.font }} name={r.name} logo={d.logo} cover={d.cover} tagline={d.tagline} items={db.items.filter((i) => i.restaurantId === r.id)} />
        </div>
      </div>
      <SaveBar dirty={dirty} onSave={save} onReset={reset} />
    </>
  );
}
