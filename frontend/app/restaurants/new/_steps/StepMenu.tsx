"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { Button, Field, FieldError, IconAction, ImageUpload, Input, NumberInput, Seg, Textarea, Toggle } from "../../../_components/ui";
import { useStore } from "../../../_lib/store";
import type { StepProps, WizardCategory, WizardItem } from "./types";

export const blankItem = (): WizardItem => ({ name: "", price: 0, description: "", isVeg: false, image: "" });

export default function StepMenu({ s, set, errors }: StepProps) {
  const { db } = useStore();
  const [open, setOpen] = useState<string>(""); // "ci.ii" of item with details open
  const menu = s.menu;
  const count = menu.reduce((a, c) => a + c.items.length, 0);

  const setMenu = (m: WizardCategory[]) => set("menu", m);
  const updCat = (ci: number, patch: Partial<WizardCategory>) => setMenu(menu.map((c, j) => (j === ci ? { ...c, ...patch } : c)));
  const updItem = (ci: number, ii: number, patch: Partial<WizardItem>) =>
    updCat(ci, { items: menu[ci].items.map((it, k) => (k === ii ? { ...it, ...patch } : it)) });

  const loadTemplate = (id: string) => {
    const t = db.templates.find((x) => x.id === id);
    if (!t) return;
    set("templateId", id);
    setMenu(t.categories.map((c) => ({ name: c.name, items: c.items.map((i) => ({ ...blankItem(), name: i.name, price: i.price })) })));
  };

  return (
    <div className="flex col gap16">
      <Seg value={s.menuMode} onChange={(v) => { set("menuMode", v); if (v === "custom" && !menu.length) setMenu([{ name: "Main Course", items: [blankItem()] }]); }}
        items={[{ value: "custom", label: "Build menu (add dishes)" }, { value: "template", label: "Start from a template" }, { value: "blank", label: "Skip for now" }]} />

      {s.menuMode === "blank" && <p className="muted small">The menu will be empty — dishes can be added later from the restaurant&apos;s Menu tab.</p>}

      {s.menuMode === "template" && (
        <>
          <p className="small muted">Pick a template to load its dishes, then edit, remove or add dishes below. Nothing is fixed — the template is only a starting point.</p>
          <div className="grid g3">
            {db.templates.map((t) => (
              <button type="button" key={t.id} className="theme-card" style={{ padding: 14, textAlign: "left", borderColor: s.templateId === t.id ? "var(--primary)" : "var(--line)" }} onClick={() => loadTemplate(t.id)}>
                <div className="semi">{t.name}</div>
                <div className="tiny muted">{t.cuisine} • {t.categories.reduce((a, c) => a + c.items.length, 0)} items</div>
                <div className="tiny muted mt4">{t.description}</div>
              </button>
            ))}
          </div>
          <FieldError error={errors.templateId} />
        </>
      )}

      {s.menuMode !== "blank" && (s.menuMode === "custom" || s.templateId) && (
        <>
          <div className="flex between center wrap gap8">
            <div className="semi">Menu dishes</div>
            <div className="flex gap8"><span className="chip">Categories: <b>{menu.length}</b></span><span className="chip">Dishes: <b>{count}</b></span></div>
          </div>
          <FieldError error={errors.menu} />
          {menu.map((c, ci) => (
            <div key={ci} className="inner flex col gap12">
              <div className="grid" style={{ gridTemplateColumns: "1fr auto", gap: 12, alignItems: "start" }}>
                <Field label="Category name" error={errors[`menu.${ci}.name`]}><Input value={c.name} placeholder="e.g. Burgers" onChange={(v) => updCat(ci, { name: v })} /></Field>
                <div style={{ paddingTop: 26 }}><IconAction icon="trash" title="Remove category" danger onClick={() => setMenu(menu.filter((_, j) => j !== ci))} /></div>
              </div>
              <FieldError error={errors[`menu.${ci}.items`]} />
              {c.items.map((it, ii) => {
                const key = `${ci}.${ii}`;
                const p = `menu.${ci}.${ii}`;
                return (
                  <div key={ii} className="flex col gap8" style={{ borderTop: "1px dashed var(--line)", paddingTop: 10 }}>
                    <div className="grid" style={{ gridTemplateColumns: "44px 2fr 1fr auto auto auto", gap: 10, alignItems: "start" }}>
                      <div style={{ width: 44, height: 44, borderRadius: 10, background: "var(--line)", overflow: "hidden", marginTop: 22 }}>{it.image && <img src={it.image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}</div>
                      <Field label="Dish name" error={errors[`${p}.name`]}><Input value={it.name} placeholder="e.g. Zinger Burger" onChange={(v) => updItem(ci, ii, { name: v })} /></Field>
                      <Field label="Price (Rs)" error={errors[`${p}.price`]}><NumberInput value={it.price} min={0} onChange={(v) => updItem(ci, ii, { price: Math.max(0, v) })} /></Field>
                      <div style={{ paddingTop: 30 }}><Toggle small checked={it.isVeg} onChange={(v) => updItem(ci, ii, { isVeg: v })} label="Veg" /></div>
                      <div style={{ paddingTop: 22 }}><Button variant="ghost" size="sm" icon={open === key ? "chevronUp" : "chevronDown"} onClick={() => setOpen(open === key ? "" : key)}>Details</Button></div>
                      <div style={{ paddingTop: 24 }}><IconAction icon="trash" title="Remove dish" danger onClick={() => updCat(ci, { items: c.items.filter((_, k) => k !== ii) })} /></div>
                    </div>
                    {open === key && (
                      <div className="grid g2" style={{ gap: 12 }}>
                        <Field label="Description (optional)"><Textarea rows={3} value={it.description} placeholder="Short description shown on the QR menu" onChange={(v) => updItem(ci, ii, { description: v })} /></Field>
                        <Field label="Dish photo (optional)"><ImageUpload kind="item" value={it.image} onChange={(v) => updItem(ci, ii, { image: v })} label="Upload dish photo" /></Field>
                      </div>
                    )}
                  </div>
                );
              })}
              <div><Button variant="outline" size="sm" icon="plus" onClick={() => updCat(ci, { items: [...c.items, blankItem()] })}>Add dish</Button></div>
            </div>
          ))}
          <div><Button variant="outline" icon="plus" onClick={() => setMenu([...menu, { name: "", items: [blankItem()] }])}>Add category</Button></div>
          <p className="tiny muted">After launch, the Super Admin can still manage every dish from Restaurants → {s.name || "restaurant"} → Menu, and the restaurant admin from its own Menu page.</p>
        </>
      )}
    </div>
  );
}
