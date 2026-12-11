"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "../_lib/store";
import { Badge, Button, Field, Modal, MultiSelect, PageHeader, Select, StatCard, Tabs, Toggle, useToast } from "../_components/ui";
import { RestaurantCell } from "../_components/data/helpers";
import { FEATURES, FEATURE_GROUPS, FEATURE_PRESETS } from "../_lib/features";

export default function FeatureAccessPage() {
  const { db, mutate } = useStore();
  const router = useRouter();
  const toast = useToast();
  const [group, setGroup] = useState<string>(FEATURE_GROUPS[0]);
  const [bulk, setBulk] = useState(false);
  const [bulkState, setBulkState] = useState({ preset: FEATURE_PRESETS[1].id, restaurants: [] as string[], mode: "replace" });
  const [bulkErr, setBulkErr] = useState("");
  const feats = FEATURES.filter((f) => f.group === group);

  const setOne = (rid: string, key: string, v: boolean) => {
    const r = db.restaurants.find((x) => x.id === rid);
    mutate((d) => ({ ...d, restaurants: d.restaurants.map((x) => (x.id === rid ? { ...x, features: { ...x.features, [key]: v }, featuresDone: true } : x)) }),
      { action: `${FEATURES.find((f) => f.key === key)?.label} ${v ? "on" : "off"}`, target: r?.name ?? "", module: "Feature Access" });
  };
  const setColumn = (key: string, v: boolean) => {
    mutate((d) => ({ ...d, restaurants: d.restaurants.map((x) => ({ ...x, features: { ...x.features, [key]: v } })) }), { action: `${FEATURES.find((f) => f.key === key)?.label} for all ${v ? "on" : "off"}`, target: "All restaurants", module: "Feature Access" });
    toast(`All restaurants: ${v ? "ON" : "OFF"}`, "info");
  };
  const applyBulk = () => {
    const p = FEATURE_PRESETS.find((x) => x.id === bulkState.preset);
    if (!p || !bulkState.restaurants.length) { setBulkErr("Select at least one restaurant"); return; }
    mutate((d) => ({
      ...d, restaurants: d.restaurants.map((x) => {
        if (!bulkState.restaurants.includes(x.id)) return x;
        const f = bulkState.mode === "replace" ? Object.fromEntries(FEATURES.map((ft) => [ft.key, false])) : { ...x.features };
        p.keys.forEach((k) => (f[k] = true));
        return { ...x, features: f, featuresDone: true };
      }),
    }), { action: `Applied preset "${p.name}"`, target: `${bulkState.restaurants.length} restaurants`, module: "Feature Access" });
    toast(`${bulkState.restaurants.length} restaurants updated`);
    setBulk(false);
  };

  const usage = (key: string) => db.restaurants.filter((r) => r.features[key]).length;
  const top = [...FEATURES].sort((a, b) => usage(b.key) - usage(a.key));

  return (
    <>
      <PageHeader title="Feature Access" subtitle="Control which modules each restaurant gets — POS, KDS, delivery, AI, games, all from here"
        actions={<Button icon="layers" onClick={() => setBulk(true)}>Bulk apply preset</Button>} />
      <div className="grid g4">
        <StatCard label="Total Modules" value={FEATURES.length} icon="toggle" />
        <StatCard label="Most used" value={<span style={{ fontSize: 18 }}>{top[0]?.label}</span>} icon="star" />
        <StatCard label="AI enabled restaurants" value={db.restaurants.filter((r) => r.features.aiVoiceAgent || r.features.aiAdvisor).length} icon="bot" />
        <StatCard label="Delivery enabled" value={db.restaurants.filter((r) => r.features.delivery).length} icon="truck" />
      </div>
      <Tabs value={group} onChange={setGroup} items={FEATURE_GROUPS.map((g) => ({ value: g, label: g, count: FEATURES.filter((f) => f.group === g).length }))} />
      <div className="card">
        <div className="card-head"><div><div className="card-title">{group} — Access Matrix</div><div className="card-sub">Click a cell to toggle on/off. Use the column header to toggle for all.</div></div></div>
        <div className="table-wrap">
          <table className="tbl matrix">
            <thead>
              <tr>
                <th>Restaurant</th>
                {feats.map((f) => (
                  <th key={f.key} style={{ minWidth: 110 }}>
                    <div>{f.label}{f.beta && " β"}</div>
                    <div className="flex gap4 center" style={{ justifyContent: "center", marginTop: 4 }}>
                      <button className="tiny text-primary" onClick={() => setColumn(f.key, true)}>All</button>/<button className="tiny muted" onClick={() => setColumn(f.key, false)}>None</button>
                    </div>
                  </th>
                ))}
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {db.restaurants.map((r) => (
                <tr key={r.id}>
                  <td><div className="flex center gap8"><RestaurantCell id={r.id} /><Badge status={r.status} /></div></td>
                  {feats.map((f) => <td key={f.key}><div style={{ display: "inline-flex" }}><Toggle small checked={!!r.features[f.key]} onChange={(v) => setOne(r.id, f.key, v)} /></div></td>)}
                  <td><Button size="xs" variant="ghost" onClick={() => router.push(`/restaurants/${r.id}/features`)}>{FEATURES.filter((f) => r.features[f.key]).length}/{FEATURES.length}</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="card">
        <div className="card-head"><div className="card-title">Feature Usage</div></div>
        <div className="grid g3" style={{ gap: 8 }}>
          {top.map((f) => (
            <div key={f.key} className="list-item">
              <div className="grow"><div className="small semi">{f.label}</div><div className="tiny muted">{f.group}</div></div>
              <span className="chip">{usage(f.key)}/{db.restaurants.length}</span>
            </div>
          ))}
        </div>
      </div>
      <Modal open={bulk} onClose={() => setBulk(false)} title="Apply a preset to multiple restaurants"
        footer={<><Button variant="ghost" onClick={() => setBulk(false)}>Cancel</Button><Button onClick={applyBulk}>Apply</Button></>}>
        <div className="flex col gap12">
          <Field label="Preset"><Select value={bulkState.preset} onChange={(v) => setBulkState({ ...bulkState, preset: v })} options={FEATURE_PRESETS.map((p) => ({ value: p.id, label: `${p.name} (${p.keys.length})` }))} /></Field>
          <Field label="Mode"><Select value={bulkState.mode} onChange={(v) => setBulkState({ ...bulkState, mode: v })} options={[{ value: "replace", label: "Replace — only the preset's modules on" }, { value: "merge", label: "Merge — keep existing modules on" }]} /></Field>
          <Field label="Restaurants" required error={bulkErr}>
            <MultiSelect value={bulkState.restaurants} onChange={(v) => { setBulkErr(""); setBulkState({ ...bulkState, restaurants: v }); }} options={db.restaurants.map((r) => ({ value: r.id, label: r.name }))} />
            <div><button className="tiny text-primary semi" onClick={() => { setBulkErr(""); setBulkState({ ...bulkState, restaurants: db.restaurants.map((r) => r.id) }); }}>Select all</button></div>
          </Field>
        </div>
      </Modal>
    </>
  );
}
