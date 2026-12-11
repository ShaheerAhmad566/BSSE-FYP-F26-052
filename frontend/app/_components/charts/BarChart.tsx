"use client";
import { useState } from "react";
import { compact } from "../../_lib/utils";

// Reference design jaisa bar chart: halkay bars + highlighted bar
export default function BarChart({ labels, values, height = 220, format = compact, highlight }: { labels: string[]; values: number[]; height?: number; format?: (n: number) => string; highlight?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...values);
  const nice = Math.ceil(max / 4 / Math.pow(10, Math.floor(Math.log10(max / 4 || 1)))) * Math.pow(10, Math.floor(Math.log10(max / 4 || 1))) * 4 || 4;
  const hi = highlight ?? values.indexOf(Math.max(...values));
  const W = 600, H = height, padL = 44, padB = 28, padT = 26;
  const cw = (W - padL) / values.length;
  const bw = Math.min(44, cw * 0.55);
  const y = (v: number) => padT + (H - padT - padB) * (1 - v / nice);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ overflow: "visible" }}>
      <defs>
        <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" style={{ fill: "var(--primary-200)" }} />
          <line x1="0" y1="0" x2="0" y2="6" style={{ stroke: "var(--primary-100)" }} strokeWidth="3" />
        </pattern>
        <pattern id="hatch2" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" style={{ fill: "var(--primary)" }} />
          <line x1="0" y1="0" x2="0" y2="6" style={{ stroke: "color-mix(in srgb, var(--primary) 80%, white)" }} strokeWidth="3" />
        </pattern>
      </defs>
      {[0, 1, 2, 3, 4].map((i) => {
        const v = (nice / 4) * i;
        return (
          <g key={i}>
            <line x1={padL} x2={W} y1={y(v)} y2={y(v)} style={{ stroke: "var(--line)" }} />
            <text x={padL - 8} y={y(v) + 4} textAnchor="end" fontSize="11" style={{ fill: "var(--muted)" }}>{format(v)}</text>
          </g>
        );
      })}
      {values.map((v, i) => {
        const x = padL + cw * i + (cw - bw) / 2;
        const on = i === hi || i === hover;
        return (
          <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} style={{ cursor: "pointer" }}>
            <rect x={padL + cw * i} y={padT} width={cw} height={H - padT - padB} fill="transparent" />
            <rect x={x} y={y(v)} width={bw} height={Math.max(2, H - padB - y(v))} rx="7" fill={on ? "url(#hatch2)" : "url(#hatch)"} />
            {on && <text x={x + bw / 2} y={y(v) - 8} textAnchor="middle" fontSize="12" fontWeight="700" style={{ fill: "var(--text)" }}>{format(v)}</text>}
            <text x={x + bw / 2} y={H - 8} textAnchor="middle" fontSize="11.5" style={{ fill: on ? "var(--text)" : "var(--muted)" }} fontWeight={on ? 700 : 400}>{labels[i]}</text>
          </g>
        );
      })}
    </svg>
  );
}
