"use client";
import { Badge, Button, FieldError, ToggleRow } from "../../../_components/ui";
import { FEATURES, FEATURE_GROUPS, FEATURE_PRESETS, allFeatures } from "../../../_lib/features";
import type { StepProps } from "./types";

export default function StepFeatures({ s, set, errors }: StepProps) {
  const applyPreset = (id: string) => {
    const p = FEATURE_PRESETS.find((x) => x.id === id);
    const f = allFeatures(false);
    p?.keys.forEach((k) => (f[k] = true));
    set("preset", id);
    set("features", f);
  };
  const on = Object.values(s.features).filter(Boolean).length;
  return (
    <div className="flex col gap16">
      <FieldError error={errors.features} />
      <div className="flex gap8 wrap center">
        <span className="label">Preset:</span>
        {FEATURE_PRESETS.map((p) => <Button key={p.id} size="sm" variant={s.preset === p.id ? "primary" : "ghost"} onClick={() => applyPreset(p.id)}>{p.name}</Button>)}
        <div className="grow" />
        <span className="chip">{on} / {FEATURES.length} on</span>
      </div>
      {FEATURE_GROUPS.map((g) => (
        <div key={g}>
          <div className="label mb8">{g}</div>
          <div className="grid g2" style={{ gap: 8 }}>
            {FEATURES.filter((f) => f.group === g).map((f) => (
              <ToggleRow key={f.key} title={f.label} desc={f.description} extra={f.beta ? <Badge tone="purple">Beta</Badge> : undefined}
                checked={!!s.features[f.key]} onChange={(v) => set("features", { ...s.features, [f.key]: v })} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
