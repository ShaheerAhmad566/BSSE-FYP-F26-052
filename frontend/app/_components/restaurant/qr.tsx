"use client";
/* eslint-disable @next/next/no-img-element */ // images data-URL / external QR hain, next/image ki zaroorat nahi
import type { DiningTable, PlatformSettings, Restaurant } from "../../_lib/types";
import { qrUrl } from "../../_lib/utils";

export const tableLink = (s: PlatformSettings, r: Restaurant, t: DiningTable) => `https://${s.qrDomain}/${r.slug}/t/${t.number}`;

export function QrCard({ s, r, t, onClick }: { s: PlatformSettings; r: Restaurant; t: DiningTable; onClick?: () => void }) {
  return (
    <div className="qr-card" onClick={onClick} style={{ cursor: onClick ? "pointer" : undefined }}>
      <div className="semi small">{r.name}</div>
      <img src={qrUrl(tableLink(s, r, t), 220, s.qrColor)} alt={`QR ${t.number}`} loading="lazy" style={{ borderRadius: s.qrStyle === "rounded" ? 12 : 0 }} />
      <div className="h3">{t.number}</div>
      <div className="tiny muted">{t.area} • {t.capacity} seats</div>
      <div className="tiny text-primary semi mt4">{s.qrLabel}</div>
    </div>
  );
}

// Saare QR ek printable page mein
export function printQrs(s: PlatformSettings, r: Restaurant, tables: DiningTable[]) {
  const w = window.open("", "_blank");
  if (!w) return false;
  const cards = tables.map((t) => `
    <div class="c"><div class="n">${r.name}</div><img src="${qrUrl(tableLink(s, r, t), 300, s.qrColor)}"/><div class="t">${t.number}</div><div class="a">${t.area} • ${t.capacity} seats</div><div class="l">${s.qrLabel}</div></div>`).join("");
  w.document.write(`<html><head><title>${r.name} — QR Codes</title><style>
    body{font-family:Segoe UI,Arial,sans-serif;margin:20px} .g{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
    .c{border:2px dashed #ccc;border-radius:14px;padding:16px;text-align:center;page-break-inside:avoid}
    .c img{width:170px;height:170px} .n{font-weight:700} .t{font-size:24px;font-weight:800} .a{color:#777;font-size:12px} .l{color:#E8603C;font-weight:700;margin-top:4px}
    </style></head><body><div class="g">${cards}</div><script>window.onload=()=>setTimeout(()=>window.print(),600)</script></body></html>`);
  w.document.close();
  return true;
}
