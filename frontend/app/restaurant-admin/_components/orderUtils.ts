import type { DB } from "@/app/_lib/types";

// Agla order number (DF-xxxx)
export function nextOrderNumber(db: DB): string {
  const max = db.orders.reduce((m, o) => Math.max(m, parseInt(o.number.replace(/\D/g, ""), 10) || 0), 1000);
  return `DF-${max + 1}`;
}

export const ACTIVE = ["pending", "accepted", "preparing", "ready"] as const;
