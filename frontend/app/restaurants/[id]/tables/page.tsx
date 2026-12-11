"use client";
import { useState } from "react";
import { useStore } from "../../../_lib/store";
import { useCurrentRestaurant } from "../_hooks";
import { Badge, Button, Field, Icon, Input, Modal, NumberInput, Seg, Select, StatCard, useConfirm, useToast } from "../../../_components/ui";
import CrudPage from "../../../_components/data/CrudPage";
import { opts } from "../../../_components/data/helpers";
import { QrCard, printQrs, tableLink } from "../../../_components/restaurant/qr";
import { qrUrl, uid } from "../../../_lib/utils";
import type { DiningTable } from "../../../_lib/types";

export default function TablesTab() {
  const { db, update, mutate } = useStore();
  const { r } = useCurrentRestaurant();
  const toast = useToast();
  const confirm = useConfirm();
  const [view, setView] = useState<"list" | "qr">("list");
  const [bulk, setBulk] = useState<{ area: string; count: number; capacity: number } | null>(null);
  const [newArea, setNewArea] = useState("");
  const [areaErr, setAreaErr] = useState("");
  const [qr, setQr] = useState<DiningTable | null>(null);
  const tables = db.tables.filter((t) => t.restaurantId === r.id);
  const s = db.settings;

  const addArea = () => {
    const n = newArea.trim();
    if (!n) return setAreaErr("Enter an area name");
    if (r.areas.some((a) => a.toLowerCase() === n.toLowerCase())) return setAreaErr("This area already exists");
    update("restaurants", r.id, { areas: [...r.areas, n] }, { action: "Added area", target: `${r.name} / ${n}`, module: "Tables" });
    setNewArea("");
  };
  const delArea = async (a: string) => {
    const n = tables.filter((t) => t.area === a).length;
    if (await confirm({ title: "Delete area?", message: `"${a}" and its ${n} tables will be deleted.` })) {
      mutate((d) => ({ ...d, restaurants: d.restaurants.map((x) => (x.id === r.id ? { ...x, areas: x.areas.filter((y) => y !== a) } : x)), tables: d.tables.filter((t) => !(t.restaurantId === r.id && t.area === a)) }), { action: "Deleted area", target: a, module: "Tables" });
    }
  };
  const bulkAdd = () => {
    if (!bulk || bulk.count < 1) return;
    let next = tables.reduce((m, t) => Math.max(m, parseInt(t.number.replace(/\D/g, "")) || 0), 0);
    const rows = Array.from({ length: bulk.count }, () => ({ id: uid("tbl"), restaurantId: r.id, number: `T-${String(++next).padStart(2, "0")}`, area: bulk.area, capacity: bulk.capacity, status: "free" as const }));
    mutate((d) => ({ ...d, tables: [...d.tables, ...rows] }), { action: `Added ${bulk.count} tables`, target: r.name, module: "Tables" });
    toast(`${bulk.count} tables + QR codes created`);
    setBulk(null);
  };

  return (
    <>
      <div className="grid g4">
        <StatCard label="Total Tables" value={tables.length} icon="table" />
        <StatCard label="Total Seats" value={tables.reduce((a, t) => a + t.capacity, 0)} icon="users" />
        <StatCard label="Occupied" value={tables.filter((t) => t.status === "occupied").length} icon="clock" />
        <StatCard label="Areas" value={r.areas.length} icon="map" />
      </div>
      <div className="card">
        <div className="card-head"><div className="card-title">Seating Areas</div></div>
        <div className="flex wrap gap8 center">
          {r.areas.map((a) => (
            <span key={a} className="chip">{a} <span className="muted">({tables.filter((t) => t.area === a).length})</span>
              <button onClick={() => delArea(a)} className="text-red" title="Delete"><Icon name="x" size={12} /></button></span>
          ))}
          <Field error={areaErr}>
            <div className="flex gap8" style={{ minWidth: 260 }}>
              <Input value={newArea} onChange={(x) => { setNewArea(x); setAreaErr(""); }} placeholder="New area (e.g. Rooftop)" className="sm" onKeyDown={(e) => e.key === "Enter" && addArea()} />
              <Button size="sm" icon="plus" onClick={addArea}>Add</Button>
            </div>
          </Field>
        </div>
      </div>

      <div className="flex between center wrap gap8">
        <Seg value={view} onChange={setView} items={[{ value: "list", label: "Tables list" }, { value: "qr", label: "QR codes" }]} />
        <div className="flex gap8">
          <Button variant="ghost" icon="printer" onClick={() => (tables.length ? printQrs(s, r, tables) || toast("Popup blocked — please allow popups", "error") : toast("Add tables first", "error"))}>Print all QR</Button>
          <Button variant="outline" icon="layers" onClick={() => setBulk({ area: r.areas[0] ?? "Main Hall", count: 5, capacity: 4 })}>Bulk add</Button>
        </div>
      </div>

      {view === "list" ? (
        <CrudPage collection="tables" itemName="Table" module="Tables" titleKey="number" scope={{ restaurantId: r.id }}
          defaults={() => ({ restaurantId: r.id, number: `T-${String(tables.length + 1).padStart(2, "0")}`, area: r.areas[0] ?? "", capacity: 4, status: "free" })}
          searchKeys={["number", "area"]}
          filters={[{ key: "area", label: "Area", options: r.areas.map((a) => ({ value: a, label: a })) }, { key: "status", label: "Status", options: opts(["free", "occupied", "reserved", "inactive"]) }]}
          sortRows={(a: DiningTable, b: DiningTable) => a.number.localeCompare(b.number, undefined, { numeric: true })}
          columns={[
            { key: "number", label: "Table", render: (t: DiningTable) => <b>{t.number}</b> },
            { key: "area", label: "Area" },
            { key: "capacity", label: "Seats", render: (t: DiningTable) => `${t.capacity} seats` },
            { key: "status", label: "Status", render: (t: DiningTable) => <Badge status={t.status} /> },
            { key: "link", label: "QR link", sortable: false, render: (t: DiningTable) => <span className="tiny muted">{tableLink(s, r, t)}</span> },
          ]}
          extraActions={(t: DiningTable) => <button className="act" title="QR" onClick={(e) => { e.stopPropagation(); setQr(t); }}><Icon name="qr" size={16} /></button>}
          fields={[
            { name: "number", label: "Table number", required: true },
            { name: "area", label: "Area", type: "select", required: true, options: () => r.areas.map((a) => ({ value: a, label: a })) },
            { name: "capacity", label: "Seats", type: "number", min: 1, max: 50 },
            { name: "status", label: "Status", type: "select", options: opts(["free", "occupied", "reserved", "inactive"]) },
          ]} />
      ) : (
        <div className="grid g5">{tables.map((t) => <QrCard key={t.id} s={s} r={r} t={t} onClick={() => setQr(t)} />)}</div>
      )}

      <Modal open={!!qr} onClose={() => setQr(null)} title={`QR — ${qr?.number}`} size="sm"
        footer={qr && <>
          <Button variant="ghost" icon="copy" onClick={() => { navigator.clipboard?.writeText(tableLink(s, r, qr)); toast("Link copied"); }}>Copy link</Button>
          <Button variant="ghost" icon="download" onClick={() => window.open(qrUrl(tableLink(s, r, qr), 600, s.qrColor), "_blank")}>Download</Button>
          <Button icon="printer" onClick={() => printQrs(s, r, [qr])}>Print</Button>
        </>}>
        {qr && <QrCard s={s} r={r} t={qr} />}
      </Modal>

      <Modal open={!!bulk} onClose={() => setBulk(null)} title="Add multiple tables at once" size="sm"
        footer={<><Button variant="ghost" onClick={() => setBulk(null)}>Cancel</Button><Button onClick={bulkAdd}>Add tables</Button></>}>
        {bulk && <div className="flex col gap12">
          <Field label="Area"><Select value={bulk.area} onChange={(v) => setBulk({ ...bulk, area: v })} options={r.areas.map((a) => ({ value: a, label: a }))} /></Field>
          <Field label="Number of tables"><NumberInput value={bulk.count} onChange={(v) => setBulk({ ...bulk, count: Math.min(100, Math.max(1, v)) })} /></Field>
          <Field label="Seats per table"><NumberInput value={bulk.capacity} onChange={(v) => setBulk({ ...bulk, capacity: Math.max(1, v) })} /></Field>
        </div>}
      </Modal>
    </>
  );
}
