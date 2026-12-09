"use client";
/* eslint-disable @next/next/no-img-element */ // images data-URL / external QR hain, next/image ki zaroorat nahi
import { useState } from "react";
import { useStore } from "../../../_lib/store";
import { useCurrentRestaurant } from "../_hooks";
import { Badge, Button, Field, IconAction, Input, Modal, Select, StatCard, Toggle, useConfirm, useToast } from "../../../_components/ui";
import CrudPage from "../../../_components/data/CrudPage";
import { applyTemplate } from "../../../_lib/actions";
import { cx, money } from "../../../_lib/utils";
import type { MenuCategory, MenuItem } from "../../../_lib/types";

export default function MenuTab() {
  const { db, add, update, mutate } = useStore();
  const { r } = useCurrentRestaurant();
  const toast = useToast();
  const confirm = useConfirm();
  const [catModal, setCatModal] = useState<{ id?: string; name: string } | null>(null);
  const [tplOpen, setTplOpen] = useState(false);
  const [tpl, setTpl] = useState({ id: db.templates[0]?.id ?? "", replace: false });
  const [activeCat, setActiveCat] = useState<string>("");

  const cats = db.categories.filter((c) => c.restaurantId === r.id).sort((a, b) => a.sort - b.sort);
  const items = db.items.filter((i) => i.restaurantId === r.id);
  const sym = db.settings.currencySymbol;
  const catName = (id: string) => cats.find((c) => c.id === id)?.name ?? "—";

  const saveCat = () => {
    if (!catModal?.name.trim()) return toast("Category ka naam likhein", "error");
    if (catModal.id) update("categories", catModal.id, { name: catModal.name }, { action: "Category rename ki", target: catModal.name, module: "Menu" });
    else add("categories", { restaurantId: r.id, name: catModal.name, sort: cats.length + 1, active: true }, { action: "Category add ki", target: `${r.name} / ${catModal.name}`, module: "Menu" });
    toast("Category save ho gayi");
    setCatModal(null);
  };
  const delCat = async (c: MenuCategory) => {
    const n = items.filter((i) => i.categoryId === c.id).length;
    if (await confirm({ title: "Category delete karein?", message: `"${c.name}" aur is ke ${n} items delete ho jayenge.` })) {
      mutate((d) => ({ ...d, categories: d.categories.filter((x) => x.id !== c.id), items: d.items.filter((i) => i.categoryId !== c.id) }), { action: "Category delete ki", target: c.name, module: "Menu" });
      if (activeCat === c.id) setActiveCat("");
      toast("Category delete ho gayi", "info");
    }
  };
  const move = (c: MenuCategory, dir: -1 | 1) => {
    const i = cats.findIndex((x) => x.id === c.id);
    const o = cats[i + dir];
    if (!o) return;
    update("categories", c.id, { sort: o.sort });
    update("categories", o.id, { sort: c.sort });
  };

  return (
    <>
      <div className="grid g4">
        <StatCard label="Categories" value={cats.length} icon="layers" />
        <StatCard label="Menu Items" value={items.length} icon="food" />
        <StatCard label="Available" value={items.filter((i) => i.available).length} icon="checkCircle" />
        <StatCard label="Avg Price" value={money(items.reduce((s, i) => s + i.price, 0) / (items.length || 1), sym)} icon="tag" />
      </div>
      <div className="grid" style={{ gridTemplateColumns: "330px minmax(0,1fr)" }}>
        <div className="card" style={{ alignSelf: "start" }}>
          <div className="card-head"><div className="card-title">Categories</div><Button size="sm" icon="plus" onClick={() => setCatModal({ name: "" })}>Add</Button></div>
          <div className="list">
            <button className={cx("list-item")} style={{ borderColor: !activeCat ? "var(--primary)" : undefined }} onClick={() => setActiveCat("")}>
              <span className="grow small semi" style={{ textAlign: "left" }}>Sab items</span><span className="chip">{items.length}</span>
            </button>
            {cats.map((c, i) => (
              <div key={c.id} className="list-item" style={{ borderColor: activeCat === c.id ? "var(--primary)" : undefined, cursor: "pointer", padding: "8px 8px 8px 12px" }} onClick={() => setActiveCat(c.id)}>
                <div className="grow"><div className="small semi">{c.name}</div><div className="tiny muted">{items.filter((x) => x.categoryId === c.id).length} items</div></div>
                <Toggle small checked={c.active} onChange={(v) => update("categories", c.id, { active: v })} />
                <div className="flex col">
                  <button className="act" style={{ height: 16 }} disabled={i === 0} onClick={(e) => { e.stopPropagation(); move(c, -1); }}>▲</button>
                  <button className="act" style={{ height: 16 }} disabled={i === cats.length - 1} onClick={(e) => { e.stopPropagation(); move(c, 1); }}>▼</button>
                </div>
                <IconAction icon="edit" title="Rename" onClick={() => setCatModal({ id: c.id, name: c.name })} />
                <IconAction icon="trash" title="Delete" danger onClick={() => delCat(c)} />
              </div>
            ))}
          </div>
          <Button variant="outline" block className="mt12" icon="template" onClick={() => setTplOpen(true)}>Template apply karein</Button>
        </div>
        <div className="flex col gap16" style={{ minWidth: 0 }}>
          <CrudPage
            key={activeCat}
            collection="items" itemName="Menu Item" module="Menu" titleKey="name" scope={activeCat ? { restaurantId: r.id, categoryId: activeCat } : { restaurantId: r.id }}
            defaults={{ restaurantId: r.id, categoryId: activeCat || cats[0]?.id || "", name: "", description: "", price: 0, image: "", available: true, variants: "", addons: "", prepTime: 15, isVeg: false, popular: false }}
            searchKeys={["name", "description"]}
            filters={[{ key: "available", label: "Availability", options: [{ value: "true", label: "Available" }, { value: "false", label: "Out of stock" }], value: (i: MenuItem) => String(i.available) }]}
            columns={[
              { key: "name", label: "Item", render: (i: MenuItem) => (
                <div className="flex center gap12">
                  {i.image ? <img src={i.image} alt="" style={{ width: 40, height: 40, borderRadius: 10, objectFit: "cover" }} /> : <span className="stat-icon"><span className="tiny bold">{i.name.slice(0, 2)}</span></span>}
                  <div><div className="semi">{i.name} {i.popular && <Badge tone="orange">Popular</Badge>} {i.isVeg && <Badge tone="green">Veg</Badge>}</div><div className="tiny muted ellipsis" style={{ maxWidth: 240 }}>{i.description}</div></div>
                </div>) },
              { key: "categoryId", label: "Category", render: (i: MenuItem) => catName(i.categoryId), value: (i: MenuItem) => catName(i.categoryId) },
              { key: "price", label: "Price", render: (i: MenuItem) => <b>{money(i.price, sym)}</b> },
              { key: "prepTime", label: "Prep", render: (i: MenuItem) => `${i.prepTime} min` },
              { key: "available", label: "Available", render: (i: MenuItem) => <Toggle small checked={i.available} onChange={(v) => { update("items", i.id, { available: v }); toast(v ? "Available" : "Out of stock", "info"); }} /> },
            ]}
            fields={[
              { name: "name", label: "Item ka naam", required: true },
              { name: "categoryId", label: "Category", type: "select", required: true, options: () => cats.map((c) => ({ value: c.id, label: c.name })) },
              { name: "price", label: `Price (${sym})`, type: "number", required: true },
              { name: "prepTime", label: "Prep time (min)", type: "number" },
              { name: "description", label: "Description", type: "textarea" },
              { name: "variants", label: "Variants (comma se)", placeholder: "Regular, Large" },
              { name: "addons", label: "Add-ons (comma se)", placeholder: "Extra Cheese, Dip" },
              { name: "image", label: "Image", type: "image" },
              { name: "available", label: "Available", type: "toggle" },
              { name: "popular", label: "Popular tag", type: "toggle" },
              { name: "isVeg", label: "Vegetarian", type: "toggle" },
            ]}
            modalSize="lg"
          />
        </div>
      </div>

      <Modal open={!!catModal} onClose={() => setCatModal(null)} title={catModal?.id ? "Category edit" : "Nayi category"} size="sm"
        footer={<><Button variant="ghost" onClick={() => setCatModal(null)}>Cancel</Button><Button onClick={saveCat}>Save</Button></>}>
        <Field label="Naam"><Input value={catModal?.name ?? ""} onChange={(v) => setCatModal((c) => (c ? { ...c, name: v } : c))} autoFocus onKeyDown={(e) => e.key === "Enter" && saveCat()} /></Field>
      </Modal>

      <Modal open={tplOpen} onClose={() => setTplOpen(false)} title="Menu template apply karein"
        footer={<><Button variant="ghost" onClick={() => setTplOpen(false)}>Cancel</Button><Button onClick={() => {
          mutate((d) => applyTemplate(d, r.id, tpl.id, tpl.replace), { action: "Menu template apply kiya", target: r.name, module: "Menu" });
          toast("Template apply ho gaya"); setTplOpen(false); setActiveCat("");
        }}>Apply</Button></>}>
        <div className="flex col gap12">
          <Field label="Template"><Select value={tpl.id} onChange={(v) => setTpl({ ...tpl, id: v })} options={db.templates.map((t) => ({ value: t.id, label: `${t.name} (${t.cuisine})` }))} /></Field>
          <div className="toggle-row"><div><div className="semi">Purana menu replace karein</div><div className="tiny muted">Off ho to naye items purane ke saath add honge</div></div><Toggle checked={tpl.replace} onChange={(v) => setTpl({ ...tpl, replace: v })} /></div>
          {tpl.replace && items.length > 0 && <div className="small text-red">Dhyan dein: {items.length} purane items delete ho jayenge.</div>}
        </div>
      </Modal>
    </>
  );
}
