"use client";
import Link from "next/link";
import { useStore } from "@/app/_lib/store";
import { Avatar, Badge, Icon } from "@/app/_components/ui";

// Restaurant chunein (abhi login nahi — owner ka login baad mein yahan aayega)
export default function RestaurantPicker() {
  const { db } = useStore();
  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20 }}>
      <div className="card" style={{ width: "100%", maxWidth: 760 }}>
        <div className="flex center gap12 mb12">
          <div className="brand-logo">D</div>
          <div><div className="h2">Restaurant Admin Panel</div><div className="small muted">Choose your restaurant — each restaurant only gets the features DineFlow has enabled for it</div></div>
        </div>
        <div className="list">
          {db.restaurants.map((r) => {
            const t = db.themes.find((x) => x.id === r.panelThemeId) ?? db.themes[0];
            const blocked = r.status === "suspended";
            const inner = (
              <>
                <Avatar name={r.name} src={r.logo} square color={t?.primary} />
                <div className="grow"><div className="semi">{r.name}</div><div className="tiny muted">{r.cuisine} • {r.city} • {Object.values(r.features).filter(Boolean).length} features</div></div>
                <Badge status={r.status} />
                {!blocked && <Icon name="arrowRight" size={16} className="muted" />}
              </>
            );
            return blocked
              ? <div key={r.id} className="list-item" style={{ opacity: .55 }} title="Suspended — please contact DineFlow">{inner}</div>
              : <Link key={r.id} href={`/restaurant-admin/${r.id}/dashboard`} className="list-item">{inner}</Link>;
          })}
        </div>
        <div className="mt16 small"><Link href="/dashboard" className="text-primary semi">← DineFlow Super Admin</Link></div>
      </div>
    </div>
  );
}
