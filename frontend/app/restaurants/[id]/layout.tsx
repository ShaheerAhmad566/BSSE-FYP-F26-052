"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import { useStore } from "../../_lib/store";
import { Avatar, Badge, Button, Dropdown, EmptyState, Icon, LinkTabs, Modal, Progress, useConfirm, useToast } from "../../_components/ui";
import ThemePreview from "../../_components/restaurant/ThemePreview";
import { deleteRestaurantCascade, duplicateRestaurant } from "../../_lib/actions";
import { setupPercent } from "../../_lib/utils";
import type { RestaurantStatus } from "../../_lib/types";

const TABS = [
  { href: "", label: "Overview", icon: "dashboard", exact: true },
  { href: "/profile", label: "Profile", icon: "store" },
  { href: "/branding", label: "Branding", icon: "palette" },
  { href: "/menu", label: "Menu", icon: "food" },
  { href: "/tables", label: "Tables & QR", icon: "qr" },
  { href: "/staff", label: "Staff", icon: "users" },
  { href: "/features", label: "Feature Access", icon: "toggle" },
  { href: "/pos", label: "POS", icon: "receipt" },
  { href: "/payments", label: "Payments", icon: "wallet" },
  { href: "/discounts", label: "Discounts", icon: "percent" },
  { href: "/orders", label: "Orders", icon: "orders" },
  { href: "/reservations", label: "Reservations", icon: "calendar" },
  { href: "/stock", label: "Stock", icon: "box" },
  { href: "/delivery", label: "Delivery", icon: "truck" },
  { href: "/analytics", label: "Analytics", icon: "chart" },
  { href: "/subscription", label: "Subscription", icon: "layers" },
  { href: "/agreement", label: "Agreement", icon: "fileSign" },
  { href: "/activity", label: "Activity", icon: "activity" },
];

export default function RestaurantLayout({ children }: { children: ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const { db, update, mutate } = useStore();
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [preview, setPreview] = useState(false);
  const r = db.restaurants.find((x) => x.id === id);

  if (!r) {
    return <div className="card"><EmptyState icon="store" title="Restaurant not found" text="It may have been deleted" action={<Button onClick={() => router.push("/restaurants")}>Restaurants list</Button>} /></div>;
  }
  const theme = db.themes.find((t) => t.id === r.themeId) ?? db.themes[0];
  const pct = setupPercent(db, r);
  const setStatus = (status: RestaurantStatus) => { update("restaurants", r.id, { status }, { action: `Set status to "${status}"`, target: r.name, module: "Restaurants" }); toast(`Status: ${status}`); };

  return (
    <>
      <div className="crumbs"><Link href="/restaurants">Restaurants</Link><Icon name="chevronRight" size={12} /><span>{r.name}</span></div>
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ height: 96, background: r.cover ? `url("${r.cover}") center/cover no-repeat` : `linear-gradient(120deg, ${theme.primary}, ${theme.accent})` }} />
        <div className="flex wrap gap16" style={{ padding: "0 20px 18px", marginTop: -34, alignItems: "flex-end" }}>
          <span style={{ border: "4px solid #fff", borderRadius: 16, display: "inline-flex" }}><Avatar name={r.name} src={r.logo} size="xl" square color={theme.primary} /></span>
          <div className="grow" style={{ minWidth: 220 }}>
            <div className="flex center gap8 wrap"><span className="h2">{r.name}</span><Badge status={r.status} dot /></div>
            <div className="small muted">{r.cuisine} • {r.city} • {r.slug}.{db.settings.website} • Owner: {r.owner}</div>
          </div>
          <div style={{ width: 200 }}><div className="tiny muted mb8">Setup {pct}%</div><Progress value={pct} /></div>
          <div className="flex gap8 no-print">
            <Button variant="ghost" icon="qr" onClick={() => setPreview(true)}>Preview</Button>
            <Button variant="outline" icon="grid" onClick={() => window.open(`/restaurant-admin/${r.id}/dashboard`, "_blank")}>Restaurant Panel</Button>
            <Dropdown trigger={<Button variant="primary" icon="chevronDown">Actions</Button>} items={[
              { label: "Go live", icon: "rocket", onClick: () => setStatus("live"), hidden: r.status === "live" },
              { label: "Testing mode", icon: "zap", onClick: () => setStatus("testing"), hidden: r.status === "testing" },
              { label: "Onboarding", icon: "clock", onClick: () => setStatus("onboarding"), hidden: r.status === "onboarding" },
              { label: "Duplicate", icon: "copy", onClick: () => { mutate((d) => duplicateRestaurant(d, r.id), { action: "Duplicated restaurant", target: r.name, module: "Restaurants" }); toast("Copy created"); router.push("/restaurants"); } },
              { label: "Suspend", icon: "power", danger: true, onClick: () => setStatus("suspended"), hidden: r.status === "suspended" },
              { label: "Delete restaurant", icon: "trash", danger: true, onClick: async () => {
                if (await confirm({ title: "Delete restaurant?", message: `All data of "${r.name}" will be deleted.` })) {
                  router.push("/restaurants");
                  mutate((d) => deleteRestaurantCascade(d, r.id), { action: "Deleted restaurant", target: r.name, module: "Restaurants" });
                  toast("Deleted", "info");
                }
              } },
            ]} />
          </div>
        </div>
      </div>
      {r.status === "suspended" && <div className="card" style={{ background: "var(--red-bg)", color: "var(--red)", padding: 12 }}><b>Suspended:</b> this restaurant&apos;s system is disabled. Customers cannot place orders. <button className="semi" style={{ textDecoration: "underline" }} onClick={() => setStatus("live")}>Reactivate</button></div>}
      <LinkTabs items={TABS.map((t) => ({ ...t, href: `/restaurants/${r.id}${t.href}` }))} />
      {children}
      <Modal open={preview} onClose={() => setPreview(false)} title="Customer QR view" size="sm">
        <ThemePreview theme={{ ...theme, font: r.font }} name={r.name} logo={r.logo} cover={r.cover} tagline={r.tagline} items={db.items.filter((i) => i.restaurantId === r.id)} />
      </Modal>
    </>
  );
}
