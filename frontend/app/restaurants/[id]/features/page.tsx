"use client";
import { useStore } from "../../../_lib/store";
import { useCurrentRestaurant } from "../_hooks";
import { Badge, Button, Dropdown, ToggleRow, useToast } from "../../../_components/ui";
import { FEATURES, FEATURE_GROUPS, FEATURE_PRESETS, PERMISSIONS, ROLES, DEFAULT_PERMISSIONS, allFeatures } from "../../../_lib/features";
import type { RoleKey } from "../../../_lib/types";

export default function FeaturesTab() {
  const { db, update } = useStore();
  const { r } = useCurrentRestaurant();
  const toast = useToast();
  const plan = db.plans.find((p) => p.id === r.planId);
  const on = FEATURES.filter((f) => r.features[f.key]).length;

  const setFeatures = (features: Record<string, boolean>, msg: string) => {
    update("restaurants", r.id, { features, featuresDone: true }, { action: msg, target: r.name, module: "Feature Access" });
  };
  const toggle = (key: string, v: boolean) => {
    setFeatures({ ...r.features, [key]: v }, `${FEATURES.find((f) => f.key === key)?.label} ${v ? "on" : "off"} kiya`);
    toast(`${FEATURES.find((f) => f.key === key)?.label} ${v ? "ON" : "OFF"}`, "info");
  };
  const applyKeys = (keys: string[], name: string) => {
    const f = allFeatures(false);
    keys.forEach((k) => (f[k] = true));
    setFeatures(f, `"${name}" apply kiya`);
    toast(`${name} apply ho gaya`);
  };
  const setPerm = (role: RoleKey, perm: string, v: boolean) => {
    const cur = r.permissions[role] ?? [];
    update("restaurants", r.id, { permissions: { ...r.permissions, [role]: v ? [...cur, perm] : cur.filter((p) => p !== perm) } }, { action: `Permission update: ${role}`, target: r.name, module: "Feature Access" });
  };

  return (
    <>
      <div className="card">
        <div className="card-head">
          <div><div className="card-title">Module Access</div><div className="card-sub">Restaurant ke admin panel aur customer app mein kaun se features chalein — {on}/{FEATURES.length} on</div></div>
          <div className="flex gap8 wrap">
            <Dropdown trigger={<Button variant="outline" icon="layers">Preset apply</Button>} items={FEATURE_PRESETS.map((p) => ({ label: p.name, onClick: () => applyKeys(p.keys, p.name) }))} />
            {plan && <Button variant="ghost" onClick={() => applyKeys(plan.features, `${plan.name} plan features`)}>Plan ke mutabiq</Button>}
            <Button variant="ghost" onClick={() => applyKeys(FEATURES.map((f) => f.key), "Sab on")}>Sab on</Button>
            <Button variant="ghost" onClick={() => applyKeys([], "Sab off")}>Sab off</Button>
          </div>
        </div>
        <div className="flex col gap16">
          {FEATURE_GROUPS.map((g) => (
            <div key={g}>
              <div className="label mb8">{g}</div>
              <div className="grid g3" style={{ gap: 8 }}>
                {FEATURES.filter((f) => f.group === g).map((f) => (
                  <ToggleRow key={f.key} title={f.label} desc={f.description} checked={!!r.features[f.key]} onChange={(v) => toggle(f.key, v)}
                    extra={<>{f.beta && <Badge tone="purple">Beta</Badge>}{plan && !plan.features.includes(f.key) && <Badge tone="gray">Plan se bahar</Badge>}</>} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div><div className="card-title">Role Permissions</div><div className="card-sub">Restaurant ke staff ke har role ko kya access hai</div></div>
          <Button variant="ghost" icon="refresh" onClick={() => { update("restaurants", r.id, { permissions: JSON.parse(JSON.stringify(DEFAULT_PERMISSIONS)) }); toast("Default permissions wapas"); }}>Default</Button>
        </div>
        <div className="table-wrap">
          <table className="tbl matrix">
            <thead><tr><th>Permission</th>{ROLES.map((x) => <th key={x.key}>{x.label}</th>)}</tr></thead>
            <tbody>
              {PERMISSIONS.map((p) => (
                <tr key={p.key}>
                  <td className="semi small">{p.label}</td>
                  {ROLES.map((x) => <td key={x.key}><input type="checkbox" className="check" checked={(r.permissions[x.key] ?? []).includes(p.key)} disabled={x.key === "owner"} onChange={(e) => setPerm(x.key, p.key, e.target.checked)} /></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
