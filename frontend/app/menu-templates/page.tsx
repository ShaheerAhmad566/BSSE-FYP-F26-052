"use client";
import { useState } from "react";
import { useStore } from "../_lib/store";
import { Button, Dropdown, Field, FieldError, Icon, IconAction, Input, Modal, NumberInput, PageHeader, Select, Toggle, useConfirm, useToast } from "../_components/ui";
import { applyTemplate } from "../_lib/actions";
import { CUISINES } from "../_lib/features";
import { cx, uid } from "../_lib/utils";
import type { MenuTemplate } from "../_lib/types";

export default function MenuTemplatesPage() {
  const { db, add, update, remove, mutate } = useStore();
  const toast = useToast();
  const confirm = useConfirm();
  const [edit, setEdit] = useState<MenuTemplate | null>(null);
  const [tried, setTried] = useState(false);
  const tplErrors = (t: MenuTemplate) => {
    const e: Record<string, string> = {};
    if (t.name.trim().length < 2) e.name = t.name.trim() ? "Name must be at least 2 characters" : "Template name is required";
    if (!t.categories.length) e.categories = "Add at least one category";
    t.categories.forEach((c, ci) => {
      if (!c.name.trim()) e[`c${ci}`] = "Category name is required";
      c.items.forEach((it, ii) => {
        if (!it.name.trim()) e[`c${ci}i${ii}`] = "Item name is required";
        else if (!(it.price > 0)) e[`c${ci}i${ii}`] = "Price must be greater than 0";
      });
    });
    return e;
  };
  const errs = tried && edit ? tplErrors(edit) : {};
  const [apply, setApply] = useState<{ tpl: MenuTemplate; rid: string; replace: boolean } | null>(null);

  const save = () => {
    if (!edit) return;
    setTried(true);
    if (Object.keys(tplErrors(edit)).length) return toast("Please fix the highlighted fields", "error");
    const clean = { ...edit, categories: edit.categories.filter((c) => c.name.trim()).map((c) => ({ ...c, items: c.items.filter((i) => i.name.trim()) })) };
    if (db.templates.some((t) => t.id === edit.id)) update("templates", edit.id, clean, { action: "Template update", target: edit.name, module: "Menu Templates" });
    else add("templates", clean, { action: "Created template", target: edit.name, module: "Menu Templates" });
    toast("Template save");
    setEdit(null); setTried(false);
  };
  const setCat = (ci: number, patch: Partial<MenuTemplate["categories"][number]>) => setEdit((e) => (e ? { ...e, categories: e.categories.map((c, i) => (i === ci ? { ...c, ...patch } : c)) } : e));

  return (
    <>
      <PageHeader title="Menu Templates" subtitle="Ready-made menus — apply to a new restaurant in one click"
        actions={<Button icon="plus" onClick={() => setEdit({ id: uid("tpl"), name: "", cuisine: CUISINES[0], description: "", categories: [{ name: "Category 1", items: [{ name: "", price: 0 }] }] })}>New template</Button>} />
      <div className="grid g3">
        {db.templates.map((t) => (
          <div key={t.id} className="card">
            <div className="card-head">
              <div><div className="card-title">{t.name}</div><div className="card-sub">{t.cuisine} • {t.categories.reduce((a, c) => a + c.items.length, 0)} items</div></div>
              <Dropdown trigger={<button className="act"><Icon name="more" /></button>} items={[
                { label: "Edit", icon: "edit", onClick: () => setEdit(JSON.parse(JSON.stringify(t))) },
                { label: "Duplicate", icon: "copy", onClick: () => { add("templates", { ...JSON.parse(JSON.stringify(t)), id: uid("tpl"), name: t.name + " Copy" }); toast("Copy created"); } },
                { label: "Delete", icon: "trash", danger: true, onClick: async () => { if (await confirm({ title: "Template delete?", message: `"${t.name}" will be deleted.` })) { remove("templates", t.id, { action: "Template delete", target: t.name, module: "Menu Templates" }); toast("Delete", "info"); } } },
              ]} />
            </div>
            <p className="small muted">{t.description}</p>
            <div className="flex col gap8 mt12">
              {t.categories.map((c) => (
                <div key={c.name} className="inner"><div className="small semi text-primary">{c.name}</div><div className="tiny muted">{c.items.map((i) => i.name).join(", ")}</div></div>
              ))}
            </div>
            <Button block variant="outline" className="mt12" icon="store" onClick={() => setApply({ tpl: t, rid: db.restaurants[0]?.id ?? "", replace: false })}>Apply to restaurant</Button>
          </div>
        ))}
      </div>

      <Modal open={!!edit} onClose={() => { setEdit(null); setTried(false); }} title="Menu template" size="lg"
        footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button icon="check" onClick={save}>Save</Button></>}>
        {edit && (
          <div className="flex col gap16">
            <div className="form-grid">
              <Field label="Name" required error={errs.name}><Input value={edit.name} onChange={(v) => setEdit({ ...edit, name: v })} /></Field>
              <Field label="Cuisine"><Select value={edit.cuisine} onChange={(v) => setEdit({ ...edit, cuisine: v })} options={CUISINES.map((c) => ({ value: c, label: c }))} /></Field>
              <Field label="Description" full><Input value={edit.description} onChange={(v) => setEdit({ ...edit, description: v })} /></Field>
            </div>
            {edit.categories.map((c, ci) => (
              <div key={ci} className="inner flex col gap8">
                <div className={errs[`c${ci}`] ? "field has-error" : ""}><FieldError error={errs[`c${ci}`]} /></div>
                <div className={cx("flex gap8 center", errs[`c${ci}`] && "field has-error")} style={{ flexDirection: "row" }}>
                  <Input value={c.name} onChange={(v) => setCat(ci, { name: v })} placeholder="Category name" />
                  <IconAction icon="trash" title="Remove category" danger onClick={() => setEdit({ ...edit, categories: edit.categories.filter((_, i) => i !== ci) })} />
                </div>
                {c.items.map((it, ii) => (
                  <div key={ii} style={{ paddingLeft: 16 }}>
                  <div className={cx("flex gap8 center", errs[`c${ci}i${ii}`] && "field has-error")} style={{ flexDirection: "row" }}>
                    <Input value={it.name} onChange={(v) => setCat(ci, { items: c.items.map((x, j) => (j === ii ? { ...x, name: v } : x)) })} placeholder="Item name" />
                    <div style={{ width: 130 }}><NumberInput value={it.price} onChange={(v) => setCat(ci, { items: c.items.map((x, j) => (j === ii ? { ...x, price: v } : x)) })} /></div>
                    <IconAction icon="x" title="Remove item" danger onClick={() => setCat(ci, { items: c.items.filter((_, j) => j !== ii) })} />
                  </div>
                  <FieldError error={errs[`c${ci}i${ii}`]} />
                  </div>
                ))}
                <div style={{ paddingLeft: 16 }}><Button size="xs" variant="soft" icon="plus" onClick={() => setCat(ci, { items: [...c.items, { name: "", price: 0 }] })}>Item</Button></div>
              </div>
            ))}
            <FieldError error={errs.categories} />
            <div><Button variant="outline" icon="plus" onClick={() => setEdit({ ...edit, categories: [...edit.categories, { name: "", items: [{ name: "", price: 0 }] }] })}>Category add</Button></div>
          </div>
        )}
      </Modal>

      <Modal open={!!apply} onClose={() => setApply(null)} title={`Apply: ${apply?.tpl.name}`} size="sm"
        footer={<><Button variant="ghost" onClick={() => setApply(null)}>Cancel</Button><Button onClick={() => {
          if (!apply) return;
          mutate((d) => applyTemplate(d, apply.rid, apply.tpl.id, apply.replace), { action: `Template "${apply.tpl.name}" apply`, target: db.restaurants.find((r) => r.id === apply.rid)?.name ?? "", module: "Menu" });
          toast("Menu applied"); setApply(null);
        }}>Apply</Button></>}>
        {apply && <div className="flex col gap12">
          <Field label="Restaurant"><Select value={apply.rid} onChange={(v) => setApply({ ...apply, rid: v })} options={db.restaurants.map((r) => ({ value: r.id, label: r.name }))} /></Field>
          <div className="toggle-row"><div><div className="semi">Replace existing menu</div><div className="tiny muted">{db.items.filter((i) => i.restaurantId === apply.rid).length} existing items</div></div><Toggle checked={apply.replace} onChange={(v) => setApply({ ...apply, replace: v })} /></div>
        </div>}
      </Modal>
    </>
  );
}
