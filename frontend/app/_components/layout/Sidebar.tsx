"use client";
import Link from "next/link";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Icon from "../ui/Icon";
import Button from "../ui/Button";
import { NAV } from "./nav";
import { useStore } from "../../_lib/store";
import { cx } from "../../_lib/utils";

export default function Sidebar({ collapsed, open, onToggle, onClose }: { collapsed: boolean; open: boolean; onToggle: () => void; onClose: () => void }) {
  const path = usePathname();
  const router = useRouter();
  const { db } = useStore();
  const [promo, setPromo] = useState(true); // closed until the next page refresh
  const badges = {
    restaurants: db.restaurants.length,
    tickets: db.tickets.filter((t) => t.status === "open").length,
    notifications: db.notifications.filter((n) => !n.read).length,
  };
  const isActive = (href: string) => {
    if (href === "/restaurants") return path === "/restaurants" || (path.startsWith("/restaurants/") && path !== "/restaurants/new");
    return path === href || path.startsWith(href + "/");
  };
  return (
    <aside className={cx("sidebar", collapsed && "collapsed", open && "open")}>
      <div className="brand">
        <div className="brand-logo">D</div>
        <div className="brand-text grow">
          <div className="brand-name">DineFlow</div>
          <div className="brand-sub">Management Panel</div>
        </div>
        <button className="act brand-text" onClick={onToggle} title="Sidebar collapse"><Icon name="sidebar" /></button>
        <button className="act mobile-only" onClick={onClose}><Icon name="x" /></button>
      </div>
      {collapsed && <button className="act" style={{ margin: "0 auto 10px" }} onClick={onToggle} title="Sidebar expand"><Icon name="sidebar" /></button>}
      <nav>
        {NAV.map((g) => (
          <div className="nav-group" key={g.label}>
            <div className="nav-label">{g.label}</div>
            {g.items.map((it) => (
              <Link key={it.href} href={it.href} onClick={onClose} className={cx("nav-item", isActive(it.href) && "active")} title={it.label}>
                <Icon name={it.icon} size={18} />
                <span className="nav-text">{it.label}</span>
                {it.badge && badges[it.badge] > 0 && <span className="nav-badge">{badges[it.badge]}</span>}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      {promo && <div className="promo">
        <button type="button" className="promo-close" title="Close" aria-label="Close" onClick={() => setPromo(false)}><Icon name="x" size={14} /></button>
        <Icon name="rocket" size={22} />
        <p>Onboard a new restaurant</p>
        <Button block size="sm" onClick={() => { onClose(); router.push("/restaurants/new"); }}>Onboard Restaurant</Button>
      </div>}
    </aside>
  );
}
