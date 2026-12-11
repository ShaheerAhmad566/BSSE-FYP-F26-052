"use client";
import { useStore } from "@/app/_lib/store";
import { useDraft } from "@/app/_lib/hooks";
import { Badge, Button, Field, NumberInput, SaveBar, Textarea, useToast } from "@/app/_components/ui";
import ThemePreview from "@/app/_components/restaurant/ThemePreview";
import { FEATURES } from "@/app/_lib/features";
import { money } from "@/app/_lib/utils";
import { useRA } from "../../_components/context";
import Guard from "../../_components/Guard";
import { useValidation, v } from "@/app/_lib/validate";

const CX_KEYS = ["qrOrdering", "seatingQuestion", "waitTimer", "aiVoiceAgent", "aiVoiceOrdering", "games", "paidGames", "strategyGuide", "restaurantStory", "otherRestaurants", "feedback", "loyalty"];

// Customer ko QR scan ke baad kya kya milta hai
export default function CustomerExperiencePage() {
  const { db, update } = useStore();
  const { restaurant: r } = useRA();
  const toast = useToast();
  const sym = db.settings.currencySymbol;
  const theme = db.themes.find((t) => t.id === r.themeId) ?? db.themes[0];
  const games = db.games.filter((g) => g.active && g.restaurants.includes(r.id));
  const { draft, set, dirty, reset, commit } = useDraft({ story: r.story, foundedYear: r.foundedYear });
  const vd = useValidation(draft, (x) => ({ foundedYear: v.range(x.foundedYear, 1900, new Date().getFullYear(), "Founded year") }));
  const link = `https://${db.settings.qrDomain}/${r.slug}/t/T-01`;
  return (
    <Guard perm="editSettings">
      <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr) 300px" }}>
        <div className="flex col gap16">
          <div className="card">
            <div className="card-head"><div><div className="card-title">Customer features</div><div className="card-sub">These are enabled by DineFlow according to your plan</div></div></div>
            <div className="grid g2" style={{ gap: 8 }}>
              {CX_KEYS.map((k) => {
                const f = FEATURES.find((x) => x.key === k);
                if (!f) return null;
                return <div key={k} className="toggle-row"><div><div className="semi small">{f.label}</div><div className="tiny muted">{f.description}</div></div><Badge status={r.features[k] ? "active" : "inactive"}>{r.features[k] ? "On" : "Off"}</Badge></div>;
              })}
            </div>
          </div>
          <div className="card">
            <div className="card-head"><div className="card-title">Games while waiting</div><span className="chip">{games.length}</span></div>
            {!r.features.games ? <div className="small muted">Games module is off.</div> : (
              <div className="list">
                {games.map((g) => <div key={g.id} className="list-item"><div className="grow"><div className="small semi">{g.name}</div><div className="tiny muted">{g.description} • {g.players} players</div></div><Badge tone={g.type === "offline" ? "blue" : "purple"}>{g.price ? money(g.price, sym) : "Free"}</Badge></div>)}
                {!games.length && <span className="small muted">No games assigned yet — request them from DineFlow</span>}
              </div>
            )}
          </div>
          <div className="card">
            <div className="card-head"><div><div className="card-title">Our story (restaurant story)</div><div className="card-sub">Shown in &quot;Our Story&quot; on the customer QR screen</div></div></div>
            <div className="form-grid">
              <Field label="Founded (year)" error={vd.errors.foundedYear}><NumberInput value={draft.foundedYear} onChange={(v) => set("foundedYear", v)} /></Field>
              <Field label="Story" full><Textarea rows={5} value={draft.story} onChange={(v) => set("story", v)} /></Field>
            </div>
          </div>
        </div>
        <div className="card" style={{ alignSelf: "start", position: "sticky", top: 96 }}>
          <div className="card-title mb12">Customer QR view</div>
          <ThemePreview theme={{ ...theme, font: r.font }} name={r.name} logo={r.logo} cover={r.cover} tagline={r.tagline} items={db.items.filter((i) => i.restaurantId === r.id)} />
          <Button block variant="ghost" className="mt12" icon="copy" onClick={() => { navigator.clipboard?.writeText(link); toast("QR link copied"); }}>QR link copy</Button>
        </div>
      </div>
      <SaveBar dirty={dirty} onReset={reset} onSave={() => { if (!vd.validate()) return toast("Please fix the highlighted fields", "error"); update("restaurants", r.id, draft, { action: "Story updated", target: r.name, module: "Restaurant Panel" }); commit(); toast("Saved"); }} />
    </Guard>
  );
}
