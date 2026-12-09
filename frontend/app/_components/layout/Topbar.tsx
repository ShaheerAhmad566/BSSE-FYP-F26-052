"use client";
import { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Icon from "../ui/Icon";
import Avatar from "../ui/Avatar";
import Dropdown from "../ui/Dropdown";
import { useConfirm } from "../ui/Confirm";
import { useToast } from "../ui/Toast";
import { ALL_NAV, titleFor } from "./nav";
import { useStore } from "../../_lib/store";
import { timeAgo } from "../../_lib/utils";

export default function Topbar({ onMenu }: { onMenu: () => void }) {
  const path = usePathname();
  const router = useRouter();
  const { db, update, mutate, resetData, syncState, syncError, reload } = useStore();
  const confirm = useConfirm();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [focus, setFocus] = useState(false);
  const unread = db.notifications.filter((n) => !n.read);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    const r = db.restaurants.filter((x) => (x.name + x.city + x.owner).toLowerCase().includes(s)).slice(0, 5).map((x) => ({ label: x.name, sub: `Restaurant • ${x.city}`, href: `/restaurants/${x.id}`, icon: "store" }));
    const p = ALL_NAV.filter((n) => n.label.toLowerCase().includes(s)).slice(0, 5).map((n) => ({ label: n.label, sub: "Page", href: n.href, icon: n.icon }));
    const o = db.orders.filter((x) => x.number.toLowerCase().includes(s)).slice(0, 3).map((x) => ({ label: x.number, sub: "Order", href: `/orders?q=${x.number}`, icon: "orders" }));
    return [...r, ...p, ...o];
  }, [q, db.restaurants, db.orders]);

  const go = (href: string) => { setQ(""); setFocus(false); router.push(href); };

  return (
    <header className="topbar no-print">
      <button className="icon-btn mobile-only" onClick={onMenu} aria-label="Menu"><Icon name="menu" /></button>
      <h1>{titleFor(path)}</h1>
      <div className="spacer" />
      <button className={`chip sync-chip ${syncState}`} title={syncState === "error" ? `${syncError} — click karke dobara load karein` : "Database sync status"}
        onClick={() => { if (syncState === "error") void reload(); }}>
        <span className="sync-dot" />
        {syncState === "saved" ? "Saved" : syncState === "saving" ? "Saving..." : syncState === "offline" ? "Offline demo" : "Sync error — Reload"}
      </button>
      <div className="top-search dd">
        <Icon name="search" size={16} />
        <input placeholder="Restaurant, page ya order search..." value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => setTimeout(() => setFocus(false), 150)}
          onKeyDown={(e) => e.key === "Enter" && results[0] && go(results[0].href)} />
        {focus && q && (
          <div className="dd-menu" style={{ left: 0, right: 0 }}>
            {results.length === 0 && <div className="small muted" style={{ padding: 10 }}>Kuch nahi mila</div>}
            {results.map((r) => (
              <button key={r.href + r.label} className="dd-item" onMouseDown={() => go(r.href)}>
                <Icon name={r.icon} size={15} /><span className="grow"><b>{r.label}</b><div className="tiny muted">{r.sub}</div></span>
              </button>
            ))}
          </div>
        )}
      </div>

      <Dropdown width={240} trigger={<button className="icon-btn" title="Quick add"><Icon name="plus" /></button>}
        items={[
          { label: "Naya restaurant", icon: "store", onClick: () => router.push("/restaurants/new") },
          { label: "Announcement bhejein", icon: "megaphone", onClick: () => router.push("/announcements?new=1") },
          { label: "Invoice banayein", icon: "receipt", onClick: () => router.push("/billing?new=1") },
          { label: "Team member add", icon: "team", onClick: () => router.push("/team") },
          { label: "Theme banayein", icon: "palette", onClick: () => router.push("/themes") },
        ]} />

      <Dropdown width={340} trigger={<button className="icon-btn" title="Notifications"><Icon name="bell" />{unread.length > 0 && <span className="dot" />}</button>}>
        {(close) => (
          <div>
            <div className="flex between center" style={{ padding: "6px 8px 10px" }}>
              <b>Notifications</b>
              <button className="tiny text-primary semi" onClick={() => mutate((d) => ({ ...d, notifications: d.notifications.map((n) => ({ ...n, read: true })) }))}>Sab read karein</button>
            </div>
            <div style={{ maxHeight: 320, overflowY: "auto" }}>
              {db.notifications.slice(0, 6).map((n) => (
                <button key={n.id} className="dd-item" style={{ alignItems: "flex-start" }} onClick={() => { update("notifications", n.id, { read: true }); close(); router.push(n.link || "/notifications"); }}>
                  <span style={{ width: 8, height: 8, borderRadius: 8, marginTop: 6, background: n.read ? "transparent" : "var(--primary)", flexShrink: 0 }} />
                  <span className="grow"><b className="small">{n.title}</b><div className="tiny muted">{n.message}</div><div className="tiny muted">{timeAgo(n.createdAt)}</div></span>
                </button>
              ))}
            </div>
            <button className="dd-item" style={{ justifyContent: "center", color: "var(--primary)", fontWeight: 600 }} onClick={() => { close(); router.push("/notifications"); }}>Sab dekhein</button>
          </div>
        )}
      </Dropdown>

      <Dropdown width={220} trigger={
        <button className="user-chip">
          <Avatar name={db.profile.name} src={db.profile.avatar} size="sm" />
          <span className="nav-text" style={{ textAlign: "left" }}><b>{db.profile.name}</b><small>{db.profile.role}</small></span>
          <Icon name="chevronDown" size={14} className="nav-text" />
        </button>}
        items={[
          { label: "My Profile", icon: "user", onClick: () => router.push("/profile") },
          { label: "Settings", icon: "settings", onClick: () => router.push("/settings") },
          { label: "Activity Logs", icon: "activity", onClick: () => router.push("/activity-logs") },
          { label: "Demo data reset", icon: "refresh", danger: true, onClick: async () => {
            if (await confirm({ title: "Demo data reset?", message: "Database ka saara data shuru wali halat mein wapas aa jayega.", confirmText: "Reset" })) {
              try { await resetData(); toast("Demo data reset ho gaya"); router.push("/dashboard"); } catch (e) { toast((e as Error).message, "error"); }
            }
          } },
        ]} />
    </header>
  );
}
