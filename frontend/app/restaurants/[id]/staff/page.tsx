"use client";
import { useStore } from "../../../_lib/store";
import { useCurrentRestaurant } from "../_hooks";
import { Avatar, Badge, Icon, StatCard, Toggle, useToast } from "../../../_components/ui";
import CrudPage from "../../../_components/data/CrudPage";
import { ROLES } from "../../../_lib/features";
import { fmtDate } from "../../../_lib/utils";
import type { Staff } from "../../../_lib/types";

export default function StaffTab() {
  const { db, update } = useStore();
  const { r } = useCurrentRestaurant();
  const toast = useToast();
  const staff = db.staff.filter((s) => s.restaurantId === r.id);
  const roleOpts = ROLES.map((x) => ({ value: x.key, label: x.label }));
  return (
    <>
      <div className="grid g4">
        <StatCard label="Total Staff" value={staff.length} icon="users" />
        <StatCard label="Active" value={staff.filter((s) => s.active).length} icon="checkCircle" />
        <StatCard label="Kitchen" value={staff.filter((s) => s.role === "kitchen").length} icon="flame" />
        <StatCard label="Waiters / Riders" value={`${staff.filter((s) => s.role === "waiter").length} / ${staff.filter((s) => s.role === "rider").length}`} icon="bike" />
      </div>
      <CrudPage collection="staff" itemName="Staff Member" module="Staff" titleKey="name" scope={{ restaurantId: r.id }}
        defaults={{ restaurantId: r.id, name: "", email: "", phone: "", role: "cashier", active: true, pin: "", joinedAt: new Date().toISOString() }}
        beforeSave={(v) => ({ ...v, pin: String(v.pin || Math.floor(1000 + Math.random() * 9000)) })}
        searchKeys={["name", "email", "phone"]}
        filters={[{ key: "role", label: "Role", options: roleOpts }, { key: "active", label: "Status", options: [{ value: "true", label: "Active" }, { value: "false", label: "Inactive" }], value: (s: Staff) => String(s.active) }]}
        columns={[
          { key: "name", label: "Name", render: (s: Staff) => <div className="flex center gap8"><Avatar name={s.name} size="sm" /><div><div className="semi">{s.name}</div><div className="tiny muted">{s.email}</div></div></div> },
          { key: "phone", label: "Phone" },
          { key: "role", label: "Role", render: (s: Staff) => <Badge tone={s.role === "owner" ? "purple" : "blue"}>{s.role}</Badge> },
          { key: "pin", label: "Login PIN", render: (s: Staff) => <code>{s.pin}</code> },
          { key: "joinedAt", label: "Joined", render: (s: Staff) => fmtDate(s.joinedAt) },
          { key: "active", label: "Active", render: (s: Staff) => <Toggle small checked={s.active} onChange={(v) => { update("staff", s.id, { active: v }); toast(v ? "Account active" : "Disable account", "info"); }} /> },
        ]}
        extraActions={(s: Staff) => (
          <button className="act" title="PIN reset" onClick={(e) => { e.stopPropagation(); const pin = String(Math.floor(1000 + Math.random() * 9000)); update("staff", s.id, { pin }, { action: "Reset PIN", target: s.name, module: "Staff" }); toast(`New PIN for ${s.name}: ${pin}`); }}>
            <Icon name="key" size={16} />
          </button>
        )}
        fields={[
          { name: "name", label: "Name", required: true },
          { name: "role", label: "Role", type: "select", required: true, options: roleOpts },
          { name: "email", label: "Email", type: "email" },
          { name: "phone", label: "Phone", type: "tel" },
          { name: "pin", label: "Login PIN (4 digit)", help: "Leave empty to generate automatically" },
          { name: "active", label: "Active", type: "toggle" },
        ]} />
    </>
  );
}
