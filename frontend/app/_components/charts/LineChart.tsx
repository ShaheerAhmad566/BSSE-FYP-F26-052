import { compact } from "../../_lib/utils";

export default function LineChart({ labels, series, height = 220 }: { labels: string[]; series: { name: string; values: number[]; color: string }[]; height?: number }) {
  const W = 600, H = height, padL = 44, padB = 26, padT = 14;
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const x = (i: number) => padL + ((W - padL - 10) / Math.max(1, labels.length - 1)) * i;
  const y = (v: number) => padT + (H - padT - padB) * (1 - v / max);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H}>
      {[0, 0.25, 0.5, 0.75, 1].map((f) => (
        <g key={f}>
          <line x1={padL} x2={W} y1={y(max * f)} y2={y(max * f)} style={{ stroke: "var(--line)" }} />
          <text x={padL - 8} y={y(max * f) + 4} textAnchor="end" fontSize="11" style={{ fill: "var(--muted)" }}>{compact(max * f)}</text>
        </g>
      ))}
      {series.map((s) => {
        const pts = s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
        return (
          <g key={s.name}>
            <polygon points={`${x(0)},${H - padB} ${pts} ${x(s.values.length - 1)},${H - padB}`} fill={s.color} opacity="0.08" />
            <polyline points={pts} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" />
            {s.values.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="3" style={{ fill: "var(--surface)" }} stroke={s.color} strokeWidth="2"><title>{`${labels[i]}: ${v}`}</title></circle>)}
          </g>
        );
      })}
      {labels.map((l, i) => <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fontSize="11" style={{ fill: "var(--muted)" }}>{l}</text>)}
    </svg>
  );
}

export function HBars({ data, format = (n: number) => String(n) }: { data: { label: string; value: number; color?: string }[]; format?: (n: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="list">
      {data.map((d) => (
        <div key={d.label}>
          <div className="flex between small mb8"><span className="semi ellipsis">{d.label}</span><span className="muted">{format(d.value)}</span></div>
          <div className="progress"><span style={{ width: `${(d.value / max) * 100}%`, background: d.color }} /></div>
        </div>
      ))}
    </div>
  );
}
