"use client";
import { useStore } from "@/app/_lib/store";
import { Button, useToast } from "@/app/_components/ui";
import { DEFAULT_PERMISSIONS, PERMISSIONS, ROLES } from "@/app/_lib/features";
import type { RoleKey } from "@/app/_lib/types";
import { useRA } from "../../../_components/context";

// Owner apne staff roles ki permissions set kare (topbar "View as" se check karein)
export default function PermissionsPage() {
  const { update } = useStore();
  const { restaurant: r, role } = useRA();
  const toast = useToast();
  const editable = role === "owner";
  const set = (rk: RoleKey, perm: string, v: boolean) => {
    const cur = r.permissions[rk] ?? [];
    update("restaurants", r.id, { permissions: { ...r.permissions, [rk]: v ? [...cur, perm] : cur.filter((p) => p !== perm) } }, { action: `Permission ${v ? "di" : "hatai"}: ${rk} / ${perm}`, target: r.name, module: "Restaurant Panel" });
  };
  return (
    <div className="card">
      <div className="card-head">
        <div><div className="card-title">Staff Role Permissions</div><div className="card-sub">{editable ? "Control what each role can access. Use \"View as\" at the top to switch roles and check." : "Only the owner can change permissions."}</div></div>
        {editable && <Button variant="ghost" icon="refresh" onClick={() => { update("restaurants", r.id, { permissions: JSON.parse(JSON.stringify(DEFAULT_PERMISSIONS)) }); toast("Restore default permissions"); }}>Default</Button>}
      </div>
      <div className="table-wrap">
        <table className="tbl matrix">
          <thead><tr><th>Permission</th>{ROLES.map((x) => <th key={x.key}>{x.label}</th>)}</tr></thead>
          <tbody>
            {PERMISSIONS.map((p) => (
              <tr key={p.key}>
                <td className="semi small">{p.label}</td>
                {ROLES.map((x) => <td key={x.key}><input type="checkbox" className="check" disabled={!editable || x.key === "owner"} checked={x.key === "owner" || (r.permissions[x.key] ?? []).includes(p.key)} onChange={(e) => set(x.key, p.key, e.target.checked)} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
