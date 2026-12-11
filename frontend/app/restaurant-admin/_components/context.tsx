"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import type { Restaurant, RoleKey, Theme } from "@/app/_lib/types";
import { useStore } from "@/app/_lib/store";
import type { RANavItem } from "./nav";

interface RACtx {
  restaurant: Restaurant;
  theme: Theme;
  role: RoleKey;
  setRole: (r: RoleKey) => void;
  has: (feature?: string[]) => boolean;     // Super Admin ne feature on kiya?
  can: (perm?: string) => boolean;          // is role ko permission hai?
  allowed: (item: RANavItem) => boolean;
  base: string;                             // /restaurant-admin/<id>
}

const Ctx = createContext<RACtx | null>(null);

export function RAProvider({ restaurant, children }: { restaurant: Restaurant; children: ReactNode }) {
  const { db } = useStore();
  const key = `ra-role-${restaurant.id}`;
  const [role, setRoleState] = useState<RoleKey>(() => {
    try { return (localStorage.getItem(key) as RoleKey) || "owner"; } catch { return "owner"; }
  });
  const setRole = (r: RoleKey) => { setRoleState(r); try { localStorage.setItem(key, r); } catch { /* ignore */ } };
  const theme = db.themes.find((t) => t.id === restaurant.panelThemeId) ?? db.themes.find((t) => t.id === "th_coral") ?? db.themes[0];
  const has = (f?: string[]) => !f || f.some((k) => !!restaurant.features[k]);
  const can = (p?: string) => !p || role === "owner" || (restaurant.permissions[role] ?? []).includes(p);
  return (
    <Ctx.Provider value={{ restaurant, theme, role, setRole, has, can, allowed: (i) => has(i.feature) && can(i.perm), base: `/restaurant-admin/${restaurant.id}` }}>
      {children}
    </Ctx.Provider>
  );
}

export function useRA(): RACtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useRA must be used inside RAProvider");
  return c;
}
