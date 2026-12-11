"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar, Icon } from "@/app/_components/ui";
import { useStore } from "@/app/_lib/store";
import { cx } from "@/app/_lib/utils";
import { RA_NAV } from "./nav";
import { useRA } from "./context";

export default function RASidebar({ collapsed, open, onToggle, onClose }: { collapsed: boolean; open: boolean; onToggle: () => void; onClose: () => void }) {
  const path = usePathname();
  const { db } = useStore();
  const { restaurant: r, allowed, base } = useRA();
  const plan = db.plans.find((p) => p.id === r.planId);
  const live = db.orders.filter((o) => o.restaurantId === r.id && ["pending", "accepted", "preparing"].includes(o.status)).length;
  const ready = db.orders.filter((o) => o.restaurantId === r.id && o.status === "ready").length;
  const badges: Record<string, number> = { orders: live, kitchen: live, waiter: ready };
  return (
    <aside className={cx("sidebar", collapsed && "collapsed", open && "open")}>
      <div className="brand">
        <span className="brand-logo" style={{ borderRadius: 12, overflow: "hidden" }}>
          {r.logo ? <img src={r.logo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Avatar name={r.name} size="sm" square color="transparent" />}
        </span>
        <div className="brand-text grow" style={{ minWidth: 0 }}>
          <div className="brand-name ellipsis" style={{ fontSize: 16 }}>{r.name}</div>
          <div className="brand-sub">Restaurant Panel</div>
        </div>
        <button className="act brand-text" onClick={onToggle} title="Sidebar collapse"><Icon name="sidebar" /></button>
        <button className="act mobile-only" onClick={onClose}><Icon name="x" /></button>
      </div>
      {collapsed && <button className="act" style={{ margin: "0 auto 10px" }} onClick={onToggle}><Icon name="sidebar" /></button>}
      <nav>
        {RA_NAV.map((g) => {
          const items = g.items.filter(allowed);
          if (!items.length) return null;
          return (
            <div className="nav-group" key={g.label}>
              <div className="nav-label">{g.label}</div>
              {items.map((it) => {
                const href = `${base}/${it.path}`;
                return (
                  <Link key={it.path} href={href} onClick={onClose} title={it.label} className={cx("nav-item", (path === href || path.startsWith(href + "/")) && "active")}>
                    <Icon name={it.icon} size={18} />
                    <span className="nav-text">{it.label}</span>
                    {badges[it.path] > 0 && <span className="nav-badge">{badges[it.path]}</span>}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>
      <Link href={`${base}/plan`} className="promo" style={{ display: "block" }}>
        <div className="tiny" style={{ opacity: .8 }}>Your plan</div>
        <div className="semi">{plan?.name ?? "—"}</div>
        <p style={{ margin: "4px 0 0" }}>{Object.values(r.features).filter(Boolean).length} features active • Powered by DineFlow</p>
      </Link>
    </aside>
  );
}
