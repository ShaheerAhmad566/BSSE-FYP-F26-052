import type { DB, Restaurant } from "./types";

export function uid(prefix = "id"): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function cx(...c: (string | false | null | undefined)[]): string {
  return c.filter(Boolean).join(" ");
}

export function money(n: number, symbol = "Rs"): string {
  return `${symbol} ${Math.round(n).toLocaleString("en-PK")}`;
}

export function compact(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return String(Math.round(n));
}

export function fmtDate(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function fmtDateTime(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function timeAgo(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "abhi";
  if (diff < 3600) return `${Math.floor(diff / 60)} min pehle`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} ghante pehle`;
  return `${Math.floor(diff / 86400)} din pehle`;
}

export function todayISO(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function isSameDay(iso: string, ref = new Date()): boolean {
  const d = new Date(iso);
  return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth() && d.getDate() === ref.getDate();
}

export function slugify(s: string): string {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export function initials(s: string): string {
  return s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
}

export function toneOf(status: string): "green" | "orange" | "red" | "blue" | "gray" | "purple" {
  const s = status.toLowerCase();
  if (["live", "active", "paid", "completed", "served", "signed", "success", "resolved", "delivered", "confirmed", "seated", "available", "sent", "free", "enabled", "true"].includes(s)) return "green";
  if (["pending", "onboarding", "preparing", "in-progress", "unpaid", "draft", "scheduled", "assigned", "picked", "on-the-way", "on-delivery", "reserved", "medium", "test"].includes(s)) return "orange";
  if (["suspended", "cancelled", "overdue", "failed", "expired", "urgent", "high", "no-show", "refunded", "inactive", "offline", "disabled", "false"].includes(s)) return "red";
  if (["testing", "accepted", "ready", "open", "occupied", "live-mode"].includes(s)) return "blue";
  if (["closed", "low"].includes(s)) return "gray";
  return "purple";
}

export interface SetupStep { key: string; label: string; done: boolean; href: string }

export function setupSteps(db: DB, r: Restaurant): SetupStep[] {
  const id = r.id;
  return [
    { key: "info", label: "Basic info", done: !!(r.name && r.owner && r.phone), href: `/restaurants/${id}/profile` },
    { key: "branding", label: "Branding & theme", done: r.brandingDone, href: `/restaurants/${id}/branding` },
    { key: "menu", label: "Menu items", done: db.items.some((i) => i.restaurantId === id), href: `/restaurants/${id}/menu` },
    { key: "tables", label: "Tables & QR", done: db.tables.some((t) => t.restaurantId === id), href: `/restaurants/${id}/tables` },
    { key: "staff", label: "Staff accounts", done: db.staff.some((s) => s.restaurantId === id), href: `/restaurants/${id}/staff` },
    { key: "features", label: "Feature access", done: r.featuresDone, href: `/restaurants/${id}/features` },
    { key: "payments", label: "Payments", done: Object.entries(r.payments).some(([k, v]) => typeof v === "boolean" && v && k !== "payAtTable"), href: `/restaurants/${id}/payments` },
    { key: "agreement", label: "Agreement signed", done: db.agreements.some((a) => a.restaurantId === id && a.status === "signed"), href: `/restaurants/${id}/agreement` },
  ];
}

export function setupPercent(db: DB, r: Restaurant): number {
  const s = setupSteps(db, r);
  return Math.round((s.filter((x) => x.done).length / s.length) * 100);
}

export function downloadCSV(filename: string, rows: Record<string, unknown>[]): void {
  if (!rows.length) return;
  const keys = Object.keys(rows[0]).filter((k) => typeof rows[0][k] !== "object");
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [keys.join(","), ...rows.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\n");
  downloadText(filename, csv, "text/csv");
}

export function downloadText(filename: string, text: string, type = "text/plain"): void {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

export function monthLabels(count = 12): { key: string; label: string }[] {
  const out: { key: string; label: string }[] = [];
  const d = new Date();
  d.setDate(1);
  for (let i = count - 1; i >= 0; i--) {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push({ key: `${m.getFullYear()}-${m.getMonth()}`, label: m.toLocaleString("en-US", { month: "short" }) });
  }
  return out;
}

export function monthKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}`;
}

export function qrUrl(data: string, size = 220, color = "1f2937"): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=8&color=${color.replace("#", "")}&data=${encodeURIComponent(data)}`;
}
