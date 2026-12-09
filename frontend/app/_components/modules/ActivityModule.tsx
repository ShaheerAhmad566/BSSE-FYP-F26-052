"use client";
import { useStore } from "../../_lib/store";
import { Avatar, Badge, Button, useConfirm, useToast } from "../ui";
import DataTable from "../data/DataTable";
import { fmtDateTime, timeAgo } from "../../_lib/utils";
import type { ActivityLog } from "../../_lib/types";

export default function ActivityModule({ match }: { match?: string }) {
  const { db, mutate } = useStore();
  const confirm = useConfirm();
  const toast = useToast();
  const rows = match ? db.logs.filter((l) => l.target.toLowerCase().includes(match.toLowerCase())) : db.logs;
  const modules = [...new Set(db.logs.map((l) => l.module))];
  return (
    <div className="card">
      <DataTable rows={rows} searchKeys={["action", "target", "user"]} exportName="activity-logs" pageSize={15}
        filters={[{ key: "module", label: "Module", options: modules.map((m) => ({ value: m, label: m })) }, { key: "user", label: "User", options: [...new Set(db.logs.map((l) => l.user))].map((u) => ({ value: u, label: u })) }]}
        toolbar={!match && <Button size="sm" variant="ghost" icon="trash" onClick={async () => { if (await confirm({ title: "Logs clear karein?", message: "Saari activity history delete ho jayegi.", confirmText: "Clear" })) { mutate((d) => ({ ...d, logs: [] })); toast("Logs clear", "info"); } }}>Clear logs</Button>}
        columns={[
          { key: "user", label: "User", render: (l: ActivityLog) => <div className="flex center gap8"><Avatar name={l.user} size="sm" /><span className="semi small">{l.user}</span></div> },
          { key: "action", label: "Action", render: (l: ActivityLog) => <span className="small">{l.action}</span> },
          { key: "target", label: "Target", render: (l: ActivityLog) => <span className="small semi">{l.target}</span> },
          { key: "module", label: "Module", render: (l: ActivityLog) => <Badge tone="gray">{l.module}</Badge> },
          { key: "createdAt", label: "Time", render: (l: ActivityLog) => <span className="small muted" title={fmtDateTime(l.createdAt)}>{timeAgo(l.createdAt)}</span> },
        ]} />
    </div>
  );
}
