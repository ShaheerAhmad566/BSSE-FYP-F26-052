"use client";
import { Avatar, Badge, StatCard } from "../_components/ui";
import CrudPage from "../_components/data/CrudPage";
import { opts } from "../_components/data/helpers";
import { timeAgo } from "../_lib/utils";
import type { TeamMember } from "../_lib/types";

const ROLE_INFO: Record<TeamMember["role"], string> = {
  "super-admin": "Sab kuch — restaurants, billing, settings",
  admin: "Restaurants add/edit, features, menu",
  support: "Tickets, restaurants ki madad",
  developer: "Technical settings, API keys, logs",
  sales: "Onboarding, agreements, plans",
};

export default function TeamPage() {
  return (
    <CrudPage collection="team" itemName="Team Member" module="Team" titleKey="name" title="DineFlow Team" subtitle="Aap ki team ke accounts aur roles"
      defaults={() => ({ name: "", email: "", phone: "", role: "support", active: true, lastActive: new Date().toISOString() })}
      stats={(rows: TeamMember[]) => (
        <>
          <div className="grid g4">
            <StatCard label="Team members" value={rows.length} icon="team" />
            <StatCard label="Active" value={rows.filter((m) => m.active).length} icon="checkCircle" />
            <StatCard label="Admins" value={rows.filter((m) => m.role === "super-admin" || m.role === "admin").length} icon="shield" />
            <StatCard label="Support" value={rows.filter((m) => m.role === "support").length} icon="ticket" />
          </div>
          <div className="card">
            <div className="card-head"><div className="card-title">Roles & Access</div></div>
            <div className="grid g5" style={{ gap: 8 }}>
              {Object.entries(ROLE_INFO).map(([k, v]) => <div key={k} className="inner"><Badge tone="purple">{k}</Badge><div className="tiny muted mt8">{v}</div></div>)}
            </div>
          </div>
        </>
      )}
      searchKeys={["name", "email", "phone"]}
      filters={[{ key: "role", label: "Role", options: opts(Object.keys(ROLE_INFO)) }]}
      columns={[
        { key: "name", label: "Naam", render: (m: TeamMember) => <div className="flex center gap8"><Avatar name={m.name} size="sm" online={m.active} /><div><div className="semi">{m.name}</div><div className="tiny muted">{m.email}</div></div></div> },
        { key: "phone", label: "Phone" },
        { key: "role", label: "Role", render: (m: TeamMember) => <Badge tone="purple">{m.role}</Badge> },
        { key: "lastActive", label: "Last active", render: (m: TeamMember) => <span className="small muted">{timeAgo(m.lastActive)}</span> },
        { key: "active", label: "Status", render: (m: TeamMember) => <Badge status={m.active ? "active" : "inactive"} /> },
      ]}
      fields={[
        { name: "name", label: "Naam", required: true },
        { name: "email", label: "Email", type: "email", required: true },
        { name: "phone", label: "Phone", type: "tel" },
        { name: "role", label: "Role", type: "select", options: opts(Object.keys(ROLE_INFO)) },
        { name: "active", label: "Active", type: "toggle" },
      ]} />
  );
}
