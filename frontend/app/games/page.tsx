"use client";
import { useStore } from "../_lib/store";
import { Badge, StatCard, Toggle } from "../_components/ui";
import CrudPage from "../_components/data/CrudPage";
import { opts, restaurantOptions } from "../_components/data/helpers";
import { money } from "../_lib/utils";
import type { Game } from "../_lib/types";

export default function GamesPage() {
  const { db, update } = useStore();
  const sym = db.settings.currencySymbol;
  return (
    <CrudPage collection="games" itemName="Game" module="Games" titleKey="name" title="Games Library" subtitle="Customer wait ke dauran kaun se games khel sakta hai — offline aur online paid"
      defaults={{ name: "", type: "offline", price: 0, players: "2", description: "", active: true, restaurants: [], plays: 0 }}
      stats={(rows: Game[]) => (
        <div className="grid g4">
          <StatCard label="Total Games" value={rows.length} icon="game" />
          <StatCard label="Offline (free)" value={rows.filter((g) => g.type === "offline").length} icon="wifiOff" />
          <StatCard label="Online paid" value={rows.filter((g) => g.type === "online-paid").length} icon="card" />
          <StatCard label="Total plays" value={rows.reduce((s, g) => s + g.plays, 0).toLocaleString()} icon="zap" />
        </div>
      )}
      searchKeys={["name", "description"]}
      filters={[{ key: "type", label: "Type", options: opts(["offline", "online-paid"]) }]}
      columns={[
        { key: "name", label: "Game", render: (g: Game) => <div><div className="semi">{g.name}</div><div className="tiny muted">{g.description}</div></div> },
        { key: "type", label: "Type", render: (g: Game) => <Badge tone={g.type === "offline" ? "blue" : "purple"}>{g.type}</Badge> },
        { key: "price", label: "Price", render: (g: Game) => (g.price ? money(g.price, sym) : "Free") },
        { key: "players", label: "Players" },
        { key: "restaurants", label: "Restaurants", value: (g: Game) => g.restaurants.length, render: (g: Game) => <span className="chip">{g.restaurants.length} restaurants</span> },
        { key: "plays", label: "Plays" },
        { key: "active", label: "Active", render: (g: Game) => <Toggle small checked={g.active} onChange={(v) => update("games", g.id, { active: v })} /> },
      ]}
      fields={[
        { name: "name", label: "Game naam", required: true },
        { name: "type", label: "Type", type: "select", options: opts(["offline", "online-paid"]) },
        { name: "price", label: `Price per game (${sym})`, type: "number", hidden: (v) => v.type === "offline" },
        { name: "players", label: "Players", placeholder: "2-4" },
        { name: "description", label: "Description", type: "textarea" },
        { name: "restaurants", label: "Kin restaurants mein available", type: "multiselect", options: restaurantOptions },
        { name: "active", label: "Active", type: "toggle" },
      ]}
      beforeSave={(v) => ({ ...v, price: v.type === "offline" ? 0 : Number(v.price) })} />
  );
}
