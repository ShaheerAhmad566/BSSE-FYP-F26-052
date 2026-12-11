"use client";
import { usePathname, useRouter } from "next/navigation";
import { useStore } from "@/app/_lib/store";
import { Avatar, Dropdown, Icon } from "@/app/_components/ui";
import { ROLES } from "@/app/_lib/features";
import { timeAgo } from "@/app/_lib/utils";
import type { RoleKey } from "@/app/_lib/types";
import { RA_ALL } from "./nav";
import { useRA } from "./context";
import ThemePicker from "./ThemePicker";

export default function RATopbar({ onMenu }: { onMenu: () => void }) {
  const path = usePathname();
  const router = useRouter();
  const { db, syncState } = useStore();
  const { restaurant: r, role, setRole, base, allowed } = useRA();
  const seg = path.replace(base + "/", "").split("/")[0];
  const title = RA_ALL.find((n) => n.path === seg)?.label ?? "Dashboard";
  const pending = db.orders.filter((o) => o.restaurantId === r.id && o.status === "pending");
  const lowStock = db.stock.filter((s) => s.restaurantId === r.id && s.quantity <= s.minLevel).length;
  const owner = db.staff.find((s) => s.restaurantId === r.id && s.role === role);

  return (
    <header className="topbar no-print">
      <button className="icon-btn mobile-only" onClick={onMenu} aria-label="Menu"><Icon name="menu" /></button>
      <h1>{title}</h1>
      <div className="spacer" />
      <span className={`chip sync-chip ${syncState}`}><span className="sync-dot" />{syncState === "saved" ? "Saved" : syncState === "saving" ? "Saving..." : syncState === "offline" ? "Offline" : "Sync error"}</span>
      <div className="flex center gap8 ra-role" title="View the panel as a specific role">
        <Icon name="eye" size={15} className="muted" />
        <select className="select sm" value={role} onChange={(e) => { setRole(e.target.value as RoleKey); router.push(`${base}/dashboard`); }}>
          {ROLES.map((x) => <option key={x.key} value={x.key}>View as: {x.label}</option>)}
        </select>
      </div>
      <ThemePicker />
      <Dropdown width={320} trigger={<button className="icon-btn" title="Alerts"><Icon name="bell" />{(pending.length > 0 || lowStock > 0) && <span className="dot" />}</button>}>
        {(close) => (
          <div>
            <div className="semi" style={{ padding: "6px 8px 10px" }}>Alerts</div>
            {pending.slice(0, 5).map((o) => (
              <button key={o.id} className="dd-item" onClick={() => { close(); router.push(`${base}/orders`); }}>
                <Icon name="orders" size={15} /><span className="grow"><b className="small">New order {o.number}</b><div className="tiny muted">{o.table} • {timeAgo(o.createdAt)}</div></span>
              </button>
            ))}
            {lowStock > 0 && allowed({ path: "stock", label: "", icon: "", feature: ["stock"], perm: "manageStock" }) && (
              <button className="dd-item" onClick={() => { close(); router.push(`${base}/stock`); }}><Icon name="alert" size={15} /><span className="small">{lowStock} items low stock pe</span></button>
            )}
            {!pending.length && !lowStock && <div className="small muted" style={{ padding: 10 }}>No new alerts</div>}
          </div>
        )}
      </Dropdown>
      <Dropdown width={230} trigger={
        <button className="user-chip">
          <Avatar name={owner?.name ?? r.owner} size="sm" />
          <span className="nav-text" style={{ textAlign: "left" }}><b>{owner?.name ?? r.owner}</b><small style={{ textTransform: "capitalize" }}>{role}</small></span>
          <Icon name="chevronDown" size={14} className="nav-text" />
        </button>}
        items={[
          { label: "Restaurant settings", icon: "settings", onClick: () => router.push(`${base}/settings`), hidden: !allowed({ path: "", label: "", icon: "", perm: "editSettings" }) },
          { label: "Help & Support", icon: "help", onClick: () => router.push(`${base}/support`) },
          { label: "Switch restaurant", icon: "store", onClick: () => router.push("/restaurant-admin") },
          { label: "DineFlow Super Admin", icon: "shield", onClick: () => router.push(`/restaurants/${r.id}`) },
        ]} />
    </header>
  );
}
