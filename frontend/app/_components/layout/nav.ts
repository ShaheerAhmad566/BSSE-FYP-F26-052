export interface NavItem { href: string; label: string; icon: string; badge?: "restaurants" | "tickets" | "notifications" }
export interface NavGroup { label: string; items: NavItem[] }

export const NAV: NavGroup[] = [
  { label: "Main", items: [
    { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
    { href: "/restaurants", label: "Restaurants", icon: "store", badge: "restaurants" },
    { href: "/restaurants/new", label: "Add Restaurant", icon: "plus" },
    { href: "/restaurant-admin", label: "Restaurant Panels", icon: "grid" },
  ] },
  { label: "Control", items: [
    { href: "/feature-access", label: "Feature Access", icon: "toggle" },
    { href: "/themes", label: "Themes Library", icon: "palette" },
    { href: "/menu-templates", label: "Menu Templates", icon: "template" },
  ] },
  { label: "Operations", items: [
    { href: "/orders", label: "Orders Monitor", icon: "orders" },
    { href: "/reservations", label: "Reservations", icon: "calendar" },
    { href: "/stock", label: "Stock Overview", icon: "box" },
    { href: "/delivery", label: "Delivery & Riders", icon: "truck" },
  ] },
  { label: "Business", items: [
    { href: "/analytics", label: "Analytics", icon: "chart" },
    { href: "/subscriptions", label: "Subscriptions", icon: "layers" },
    { href: "/billing", label: "Billing & Invoices", icon: "receipt" },
    { href: "/payment-gateways", label: "Payment Gateways", icon: "card" },
    { href: "/agreements", label: "Agreements", icon: "fileSign" },
  ] },
  { label: "Engagement", items: [
    { href: "/ai-settings", label: "AI Settings", icon: "bot" },
    { href: "/games", label: "Games Library", icon: "game" },
    { href: "/announcements", label: "Announcements", icon: "megaphone" },
  ] },
  { label: "Support", items: [
    { href: "/support", label: "Support Tickets", icon: "ticket", badge: "tickets" },
    { href: "/notifications", label: "Notifications", icon: "bell", badge: "notifications" },
  ] },
  { label: "System", items: [
    { href: "/team", label: "DineFlow Team", icon: "team" },
    { href: "/activity-logs", label: "Activity Logs", icon: "activity" },
    { href: "/settings", label: "Settings", icon: "settings" },
    { href: "/profile", label: "My Profile", icon: "user" },
  ] },
];

export const ALL_NAV = NAV.flatMap((g) => g.items);

export function titleFor(path: string): string {
  if (path === "/restaurants/new") return "Add Restaurant";
  if (path.startsWith("/restaurants/")) return "Restaurant Details";
  const hit = [...ALL_NAV].sort((a, b) => b.href.length - a.href.length).find((n) => path === n.href || path.startsWith(n.href + "/"));
  return hit?.label === "Dashboard" ? "Overview" : hit?.label ?? "DineFlow";
}
