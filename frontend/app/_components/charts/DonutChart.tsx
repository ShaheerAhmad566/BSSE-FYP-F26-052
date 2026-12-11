import type { ReactNode } from "react";

export interface Seg { label: string; value: number; color: string }

export default function DonutChart({ data, size = 200, thickness = 22, center }: { data: Seg[]; size?: number; thickness?: number; center?: ReactNode }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const r = (size - thickness) / 2;
  const C = 2 * Math.PI * r;
  const gap = data.length > 1 ? 6 : 0;
  const offsets = data.reduce<number[]>((acc, d, i) => [...acc, i === 0 ? 0 : acc[i - 1] + (data[i - 1].value / total) * C], []);
  return (
    <div style={{ position: "relative", width: size, height: size, margin: "0 auto" }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: "var(--track)" }} strokeWidth={thickness} />
        {data.map((d, i) => {
          const len = Math.max(0, (d.value / total) * C - gap);
          return <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: d.color }} strokeWidth={thickness} strokeDasharray={`${len} ${C}`} strokeDashoffset={-offsets[i]} strokeLinecap="round" />;
        })}
      </svg>
      {center && <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", textAlign: "center" }}><div>{center}</div></div>}
    </div>
  );
}

export function Legend({ data, total }: { data: Seg[]; total?: number }) {
  const t = total ?? (data.reduce((s, d) => s + d.value, 0) || 1);
  return (
    <div className="legend" style={{ justifyContent: "center" }}>
      {data.map((d) => <span key={d.label}><i style={{ background: d.color }} />{d.label} {Math.round((d.value / t) * 100)}%</span>)}
    </div>
  );
}
