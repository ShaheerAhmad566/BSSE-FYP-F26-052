"use client";
import { useState } from "react";
import { useStore } from "../_lib/store";
import { Badge, Button, ColorInput, Dropdown, Field, Icon, Input, Modal, NumberInput, PageHeader, Select, Toggle, useConfirm, useToast } from "../_components/ui";
import ThemePreview from "../_components/restaurant/ThemePreview";
import { FONTS, fontStack } from "../_lib/features";
import { uid } from "../_lib/utils";
import type { Theme } from "../_lib/types";

const BLANK: Omit<Theme, "id"> = { name: "New Theme", primary: "#E8603C", accent: "#F4A261", background: "#FFF6F2", surface: "#FFFFFF", text: "#2B1D18", radius: 16, font: "Poppins", dark: false };

export default function ThemesPage() {
  const { db, add, update, remove } = useStore();
  const toast = useToast();
  const confirm = useConfirm();
  const [edit, setEdit] = useState<Theme | null>(null);
  const [preview, setPreview] = useState<Theme | null>(null);
  const used = (id: string) => db.restaurants.filter((r) => r.themeId === id);

  const save = () => {
    if (!edit) return;
    if (!edit.name.trim() || edit.name.trim().length < 2) { setNameErr(edit.name.trim() ? "Theme name must be at least 2 characters" : "Theme name is required"); return; }
    if (db.themes.some((t) => t.id !== edit.id && t.name.trim().toLowerCase() === edit.name.trim().toLowerCase())) { setNameErr("A theme with this name already exists"); return; }
    if (db.themes.some((t) => t.id === edit.id)) update("themes", edit.id, edit, { action: "Updated theme", target: edit.name, module: "Themes" });
    else add("themes", edit, { action: "Created theme", target: edit.name, module: "Themes" });
    toast("Theme saved");
    setEdit(null);
  };
  const del = async (t: Theme) => {
    const u = used(t.id);
    if (u.length) return toast(`${u.length} restaurants are using this theme — change them first`, "error");
    if (await confirm({ title: "Delete theme?", message: `"${t.name}" will be deleted.` })) { remove("themes", t.id, { action: "Deleted theme", target: t.name, module: "Themes" }); toast("Deleted", "info"); }
  };
  const [nameErr, setNameErr] = useState("");
  const set = <K extends keyof Theme>(k: K, v: Theme[K]) => { if (k === "name") setNameErr(""); setEdit((e) => (e ? { ...e, [k]: v } : e)); };

  return (
    <>
      <PageHeader title="Themes Library" subtitle={`${db.themes.length} customer themes — each restaurant can choose one of these for its QR menu`}
        actions={<Button icon="plus" onClick={() => setEdit({ id: uid("th"), ...BLANK })}>New theme</Button>} />
      <div className="grid g4">
        {db.themes.map((t) => (
          <div key={t.id} className="card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ background: t.background, padding: 16, color: t.text, fontFamily: fontStack(t.font) }}>
              <div style={{ background: t.primary, color: "#fff", borderRadius: t.radius, padding: "10px 12px", fontWeight: 700, fontSize: 13 }}>Restaurant Menu</div>
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                {[1, 2].map((i) => <div key={i} style={{ flex: 1, background: t.surface, borderRadius: t.radius, padding: 8, border: `1px solid ${t.dark ? "#ffffff18" : "#0000000d"}` }}><div style={{ height: 26, borderRadius: t.radius / 2, background: t.accent, opacity: .8 }} /><div style={{ fontSize: 11, marginTop: 6, fontWeight: 600 }}>Item {i}</div><div style={{ fontSize: 10.5, color: t.primary, fontWeight: 700 }}>Rs 450</div></div>)}
              </div>
            </div>
            <div style={{ padding: 14 }}>
              <div className="flex between center">
                <div><div className="semi">{t.name}</div><div className="tiny muted">{t.font} • radius {t.radius}{t.dark ? " • Dark" : ""}</div></div>
                <Dropdown trigger={<button className="act"><Icon name="more" /></button>} items={[
                  { label: "Preview", icon: "eye", onClick: () => setPreview(t) },
                  { label: "Edit", icon: "edit", onClick: () => setEdit({ ...t }) },
                  { label: "Duplicate", icon: "copy", onClick: () => { add("themes", { ...t, id: uid("th"), name: t.name + " Copy" }, { action: "Duplicated theme", target: t.name, module: "Themes" }); toast("Copy created"); } },
                  { label: "Delete", icon: "trash", danger: true, onClick: () => del(t) },
                ]} />
              </div>
              <div className="flex gap4 mt8">{[t.primary, t.accent, t.background, t.surface, t.text].map((c, i) => <span key={i} title={c} style={{ width: 22, height: 22, borderRadius: 6, background: c, border: "1px solid #0001" }} />)}</div>
              <div className="mt8">{used(t.id).length ? <Badge tone="green">Used by {used(t.id).length} restaurants</Badge> : <Badge tone="gray">Unused</Badge>}</div>
            </div>
          </div>
        ))}
      </div>

      <Modal open={!!edit} onClose={() => { setEdit(null); setNameErr(""); }} title={edit && db.themes.some((t) => t.id === edit.id) ? "Theme edit" : "New theme"} size="lg"
        footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button icon="check" onClick={save}>Save Theme</Button></>}>
        {edit && (
          <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr) 270px" }}>
            <div className="form-grid">
              <Field label="Name" full required error={nameErr}><Input value={edit.name} onChange={(v) => set("name", v)} /></Field>
              <Field label="Primary"><ColorInput value={edit.primary} onChange={(v) => set("primary", v)} /></Field>
              <Field label="Accent"><ColorInput value={edit.accent} onChange={(v) => set("accent", v)} /></Field>
              <Field label="Background"><ColorInput value={edit.background} onChange={(v) => set("background", v)} /></Field>
              <Field label="Surface (cards)"><ColorInput value={edit.surface} onChange={(v) => set("surface", v)} /></Field>
              <Field label="Text"><ColorInput value={edit.text} onChange={(v) => set("text", v)} /></Field>
              <Field label="Font"><Select value={edit.font} onChange={(v) => set("font", v)} options={FONTS.map((f) => ({ value: f, label: f }))} /></Field>
              <Field label="Corner radius"><NumberInput value={edit.radius} onChange={(v) => set("radius", Math.max(0, Math.min(30, v)))} /></Field>
              <Field label="Dark theme"><div className="toggle-row"><span className="small muted">{edit.dark ? "Dark" : "Light"}</span><Toggle checked={edit.dark} onChange={(v) => set("dark", v)} /></div></Field>
            </div>
            <ThemePreview theme={edit} name="Preview Restaurant" />
          </div>
        )}
      </Modal>
      <Modal open={!!preview} onClose={() => setPreview(null)} title={preview?.name ?? ""} size="sm">{preview && <ThemePreview theme={preview} name="Demo Restaurant" />}</Modal>
    </>
  );
}
