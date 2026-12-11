"use client";
import { Badge } from "@/app/_components/ui";
import { useRA } from "../../../_components/context";
import { ThemeGrid } from "../../../_components/ThemePicker";

// Panel theme — 30 themes, the whole panel changes on click
export default function AppearancePage() {
  const { theme } = useRA();
  return (
    <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr) 320px" }}>
      <div className="card">
        <div className="card-head"><div><div className="card-title">Panel Theme</div><div className="card-sub">This only changes the look of your admin panel. The customer QR menu theme is under &quot;Customer Branding&quot;.</div></div><Badge tone="purple">{theme.name}</Badge></div>
        <ThemeGrid />
      </div>
      <div className="card">
        <div className="card-title mb12">Preview</div>
        <div className="flex col gap8">
          <div className="inner flex between center"><span className="semi">Today&apos;s sales</span><span className="trend up">↑ 12%</span></div>
          <div className="flex gap8"><button className="btn btn-primary">Primary</button><button className="btn btn-outline">Outline</button><button className="btn btn-ghost">Ghost</button></div>
          <div className="flex gap8 wrap"><Badge status="completed" /><Badge status="pending" /><Badge status="cancelled" /><Badge status="ready" /></div>
          <div className="progress"><span style={{ width: "64%" }} /></div>
          <input className="input" placeholder="Input field" readOnly />
          <div className="small muted">Font: {theme.font} • {theme.dark ? "Dark" : "Light"} • radius {theme.radius}px</div>
        </div>
      </div>
    </div>
  );
}
