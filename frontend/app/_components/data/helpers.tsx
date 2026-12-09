"use client";
import Link from "next/link";
import Avatar from "../ui/Avatar";
import { useStore } from "../../_lib/store";
import type { DB } from "../../_lib/types";
import type { Opt } from "../ui/Fields";

export const restaurantOptions = (db: DB): Opt[] => db.restaurants.map((r) => ({ value: r.id, label: r.name }));
export const opts = (arr: readonly string[]): Opt[] => arr.map((v) => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1).replace(/-/g, " ") }));

export function RestaurantCell({ id, link = true }: { id: string; link?: boolean }) {
  const { db } = useStore();
  const r = db.restaurants.find((x) => x.id === id);
  if (!r) return <span className="muted">Deleted</span>;
  const theme = db.themes.find((t) => t.id === r.themeId);
  const inner = (
    <span className="flex center gap8">
      <Avatar name={r.name} src={r.logo} size="sm" square color={theme?.primary} />
      <span className="semi ellipsis" style={{ maxWidth: 160 }}>{r.name}</span>
    </span>
  );
  return link ? <Link href={`/restaurants/${r.id}`} onClick={(e) => e.stopPropagation()}>{inner}</Link> : inner;
}
