"use client";
import { fontStack } from "../../_lib/features";
/* eslint-disable @next/next/no-img-element */ // data-URL / external images, next/image not needed
import type { Theme } from "../../_lib/types";
import { initials } from "../../_lib/utils";

// Customer QR menu ka mobile preview — selected theme ke saath
export default function ThemePreview({ theme, name, logo, cover, items = [], table = "T-01", tagline }: { theme: Theme; name: string; logo?: string; cover?: string; items?: { name: string; price: number }[]; table?: string; tagline?: string }) {
  const list = items.length ? items.slice(0, 4) : [{ name: "Chicken Karahi", price: 1450 }, { name: "Zinger Burger", price: 650 }, { name: "Mint Margarita", price: 390 }];
  const r = theme.radius;
  return (
    <div className="phone">
      <div className="phone-screen" style={{ background: theme.background, color: theme.text, fontFamily: fontStack(theme.font) }}>
        <div style={{ background: cover ? `linear-gradient(180deg, rgba(0,0,0,.15), rgba(0,0,0,.6)), url("${cover}") center/cover no-repeat` : theme.primary, color: "#fff", padding: cover ? "58px 16px 14px" : "22px 16px 18px", transition: "padding .2s" }}>
          <div className="flex center gap8">
            <div style={{ width: 40, height: 40, borderRadius: r, background: cover ? theme.primary : "rgba(255,255,255,.25)", border: cover ? "2px solid #fff" : undefined, display: "grid", placeItems: "center", fontWeight: 800, overflow: "hidden" }}>
              {logo ? <img src={logo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : initials(name || "R")}
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>{name || "Restaurant"}</div>
              <div style={{ fontSize: 11, opacity: .85 }}>Table {table} • {tagline || "Welcome!"}</div>
            </div>
          </div>
        </div>
        <div style={{ padding: 12, display: "flex", gap: 6 }}>
          {["Popular", "Main", "Drinks"].map((c, i) => (
            <span key={c} style={{ padding: "5px 11px", borderRadius: 30, fontSize: 11, fontWeight: 600, background: i === 0 ? theme.primary : theme.surface, color: i === 0 ? "#fff" : theme.text, border: `1px solid ${theme.dark ? "#ffffff22" : "#00000012"}` }}>{c}</span>
          ))}
        </div>
        <div style={{ padding: "0 12px", display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
          {list.map((it) => (
            <div key={it.name} style={{ background: theme.surface, borderRadius: r, padding: 10, display: "flex", gap: 10, alignItems: "center", border: `1px solid ${theme.dark ? "#ffffff14" : "#0000000d"}` }}>
              <div style={{ width: 42, height: 42, borderRadius: r * 0.7, background: theme.accent, opacity: .85 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 12.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.name}</div>
                <div style={{ fontSize: 11.5, color: theme.primary, fontWeight: 700 }}>Rs {it.price}</div>
              </div>
              <div style={{ width: 26, height: 26, borderRadius: 30, background: theme.primary, color: "#fff", display: "grid", placeItems: "center", fontWeight: 800 }}>+</div>
            </div>
          ))}
        </div>
        <div style={{ padding: 12 }}>
          <div style={{ background: theme.primary, color: "#fff", borderRadius: r, padding: "11px 14px", display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 13 }}>
            <span>View Cart (2)</span><span>Rs 2,100</span>
          </div>
        </div>
      </div>
    </div>
  );
}
