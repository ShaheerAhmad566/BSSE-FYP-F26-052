"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "../_lib/store";
import { Avatar, Badge, Button, Dropdown, Icon, Modal, PageHeader, Progress, Seg, StatCard, useConfirm, useToast } from "../_components/ui";
import DataTable, { type Column } from "../_components/data/DataTable";
import { opts } from "../_components/data/helpers";
import ThemePreview from "../_components/restaurant/ThemePreview";
import { deleteRestaurantCascade, duplicateRestaurant } from "../_lib/actions";
import { CITIES } from "../_lib/features";
import { fmtDate, money, setupPercent } from "../_lib/utils";
import type { Restaurant, RestaurantStatus } from "../_lib/types";

export default function RestaurantsPage() {
  const { db, update, mutate } = useStore();
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [view, setView] = useState<"table" | "grid">("table");
  const [preview, setPreview] = useState<Restaurant | null>(null);
  const sym = db.settings.currencySymbol;

  const revenue = (id: string) => db.orders.filter((o) => o.restaurantId === id && o.status !== "cancelled").reduce((s, o) => s + o.total, 0);
  const themeOf = (r: Restaurant) => db.themes.find((t) => t.id === r.themeId) ?? db.themes[0];

  const setStatus = (r: Restaurant, status: RestaurantStatus) => {
    update("restaurants", r.id, { status }, { action: `Set status to "${status}"`, target: r.name, module: "Restaurants" });
    toast(`${r.name} is now ${status}`);
  };
  const del = async (r: Restaurant) => {
    if (await confirm({ title: "Delete restaurant?", message: `"${r.name}" and all its data (menu, tables, staff, orders) will be deleted.` })) {
      mutate((d) => deleteRestaurantCascade(d, r.id), { action: "Deleted restaurant", target: r.name, module: "Restaurants" });
      toast("Restaurant deleted", "info");
    }
  };
  const menuFor = (r: Restaurant) => [
    { label: "View details", icon: "eye", onClick: () => router.push(`/restaurants/${r.id}`) },
    { label: "Edit profile", icon: "edit", onClick: () => router.push(`/restaurants/${r.id}/profile`) },
    { label: "Feature access", icon: "toggle", onClick: () => router.push(`/restaurants/${r.id}/features`) },
    { label: "Customer QR preview", icon: "qr", onClick: () => setPreview(r) },
    { label: "Restaurant admin panel", icon: "grid", onClick: () => window.open(`/restaurant-admin/${r.id}/dashboard`, "_blank") },
    { label: "Duplicate", icon: "copy", onClick: () => { mutate((d) => duplicateRestaurant(d, r.id), { action: "Duplicated restaurant", target: r.name, module: "Restaurants" }); toast("Copy created (in onboarding)"); } },
    { label: "Go live", icon: "rocket", onClick: () => setStatus(r, "live"), hidden: r.status === "live" },
    { label: "Testing mode", icon: "zap", onClick: () => setStatus(r, "testing"), hidden: r.status === "testing" },
    { label: "Suspend", icon: "power", onClick: () => setStatus(r, "suspended"), hidden: r.status === "suspended", danger: true },
    { label: "Delete", icon: "trash", onClick: () => del(r), danger: true },
  ];

  const columns: Column<Restaurant>[] = [
    { key: "name", label: "Restaurant", render: (r) => (
      <div className="flex center gap12">
        <Avatar name={r.name} src={r.logo} square color={themeOf(r).primary} />
        <div><div className="semi">{r.name}</div><div className="tiny muted">{r.slug}.{db.settings.website}</div></div>
      </div>) },
    { key: "owner", label: "Owner", render: (r) => <div><div className="small semi">{r.owner}</div><div className="tiny muted">{r.phone}</div></div> },
    { key: "city", label: "City" },
    { key: "planId", label: "Plan", render: (r) => <span className="chip">{db.plans.find((p) => p.id === r.planId)?.name ?? "—"}</span> },
    { key: "setup", label: "Setup", value: (r) => setupPercent(db, r), render: (r) => <div style={{ width: 120 }}><Progress value={setupPercent(db, r)} small showLabel /></div> },
    { key: "revenue", label: "Revenue", value: (r) => revenue(r.id), render: (r) => <span className="semi">{money(revenue(r.id), sym)}</span> },
    { key: "status", label: "Status", render: (r) => <Badge status={r.status} /> },
  ];

  const count = (s: RestaurantStatus) => db.restaurants.filter((r) => r.status === s).length;

  return (
    <>
      <PageHeader title="Restaurants" subtitle="All restaurants on DineFlow — add, update, suspend or delete"
        actions={<><Seg value={view} onChange={setView} items={[{ value: "table", label: "Table" }, { value: "grid", label: "Grid" }]} /><Button icon="plus" onClick={() => router.push("/restaurants/new")}>Add Restaurant</Button></>} />
      <div className="grid g4">
        <StatCard label="Total Restaurants" value={db.restaurants.length} icon="store" />
        <StatCard label="Live" value={count("live")} icon="rocket" />
        <StatCard label="Onboarding / Testing" value={count("onboarding") + count("testing")} icon="clock" />
        <StatCard label="Suspended" value={count("suspended")} icon="power" />
      </div>

      {view === "table" ? (
        <div className="card">
          <DataTable rows={db.restaurants} columns={columns} searchKeys={["name", "owner", "city", "phone", "slug"]} exportName="restaurants"
            filters={[
              { key: "status", label: "Status", options: opts(["live", "testing", "onboarding", "suspended"]) },
              { key: "planId", label: "Plan", options: db.plans.map((p) => ({ value: p.id, label: p.name })) },
              { key: "city", label: "City", options: CITIES.map((c) => ({ value: c, label: c })) },
            ]}
            selectable
            bulkActions={(ids, clear) => (<>
              <Button size="sm" variant="ghost" onClick={() => { ids.forEach((id) => update("restaurants", id, { status: "live" })); toast(`${ids.length} set live`); clear(); }}>Go live</Button>
              <Button size="sm" variant="ghost" onClick={() => { ids.forEach((id) => update("restaurants", id, { status: "suspended" })); toast(`${ids.length} suspended`, "info"); clear(); }}>Suspend</Button>
            </>)}
            onBulkDelete={async (ids) => {
              if (await confirm({ title: "Delete restaurants?", message: `${ids.length} restaurants and all their data will be deleted.` })) {
                mutate((d) => ids.reduce((acc, id) => deleteRestaurantCascade(acc, id), d), { action: `Deleted ${ids.length} restaurants`, target: "Bulk", module: "Restaurants" });
                toast("Deleted", "info");
              }
            }}
            onRowClick={(r) => router.push(`/restaurants/${r.id}`)}
            actions={(r) => <Dropdown trigger={<button className="act"><Icon name="more" /></button>} items={menuFor(r)} />}
          />
        </div>
      ) : (
        <div className="grid g3">
          {db.restaurants.map((r) => {
            const t = themeOf(r);
            return (
              <div key={r.id} className="card" style={{ padding: 0, overflow: "hidden" }}>
                <div style={{ height: 70, background: r.cover ? `url(${r.cover}) center/cover` : `linear-gradient(120deg, ${t.primary}, ${t.accent})` }} />
                <div style={{ padding: 16, marginTop: -36 }}>
                  <div className="flex between" style={{ alignItems: "flex-end" }}>
                    <span style={{ border: "3px solid #fff", borderRadius: 14, display: "inline-flex" }}><Avatar name={r.name} src={r.logo} size="lg" square color={t.primary} /></span>
                    <Dropdown trigger={<button className="act"><Icon name="more" /></button>} items={menuFor(r)} />
                  </div>
                  <Link href={`/restaurants/${r.id}`} className="h3 mt8" style={{ display: "block" }}>{r.name}</Link>
                  <div className="small muted">{r.cuisine} • {r.city}</div>
                  <div className="flex gap8 mt8 wrap"><Badge status={r.status} /><span className="chip">{db.plans.find((p) => p.id === r.planId)?.name}</span></div>
                  <div className="mt12"><div className="tiny muted mb8">Setup progress</div><Progress value={setupPercent(db, r)} showLabel /></div>
                  <div className="flex between mt12 small"><span className="muted">Since {fmtDate(r.createdAt)}</span><b>{money(revenue(r.id), sym)}</b></div>
                </div>
              </div>
            );
          })}
          <button className="card" onClick={() => router.push("/restaurants/new")} style={{ display: "grid", placeItems: "center", minHeight: 260, borderStyle: "dashed", color: "var(--primary)" }}>
            <div style={{ textAlign: "center" }}><Icon name="plus" size={32} /><div className="semi mt8">New restaurant</div></div>
          </button>
        </div>
      )}

      <Modal open={!!preview} onClose={() => setPreview(null)} title={`${preview?.name} — Customer QR view`} size="sm">
        {preview && <ThemePreview theme={themeOf(preview)} name={preview.name} logo={preview.logo} cover={preview.cover} tagline={preview.tagline} items={db.items.filter((i) => i.restaurantId === preview.id)} />}
      </Modal>
    </>
  );
}
