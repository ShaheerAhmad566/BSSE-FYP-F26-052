"use client";
import Link from "next/link";
import { useState } from "react";
import { useStore } from "../_lib/store";
import { Button, EmptyState, Icon, IconAction, PageHeader, Tabs, useConfirm, useToast } from "../_components/ui";
import { fmtDateTime, timeAgo } from "../_lib/utils";

const ICON = { info: "info", success: "checkCircle", warning: "alert", danger: "alert" } as const;
const COLOR = { info: "var(--blue)", success: "var(--green)", warning: "var(--primary)", danger: "var(--red)" } as const;

export default function NotificationsPage() {
  const { db, update, remove, mutate } = useStore();
  const toast = useToast();
  const confirm = useConfirm();
  const [tab, setTab] = useState<"all" | "unread" | "read">("all");
  const list = db.notifications.filter((n) => (tab === "all" ? true : tab === "unread" ? !n.read : n.read));
  return (
    <>
      <PageHeader title="Notifications" subtitle="Platform ki saari alerts aur updates"
        actions={<>
          <Button variant="ghost" icon="check" onClick={() => { mutate((d) => ({ ...d, notifications: d.notifications.map((n) => ({ ...n, read: true })) })); toast("Sab read"); }}>Sab read</Button>
          <Button variant="ghost" icon="trash" onClick={async () => { if (await confirm({ title: "Sab clear?", message: "Saari notifications delete ho jayengi.", confirmText: "Clear" })) { mutate((d) => ({ ...d, notifications: [] })); toast("Clear", "info"); } }}>Clear all</Button>
        </>} />
      <Tabs value={tab} onChange={setTab} items={[{ value: "all", label: "All", count: db.notifications.length }, { value: "unread", label: "Unread", count: db.notifications.filter((n) => !n.read).length }, { value: "read", label: "Read" }]} />
      <div className="card">
        {!list.length ? <EmptyState icon="bell" title="Koi notification nahi" /> : (
          <div className="list">
            {list.map((n) => (
              <div key={n.id} className="list-item" style={{ background: n.read ? undefined : "#fff", borderColor: n.read ? undefined : "var(--primary-100)" }}>
                <span className="stat-icon" style={{ color: COLOR[n.type], background: "var(--soft)" }}><Icon name={ICON[n.type]} /></span>
                <Link href={n.link || "#"} className="grow" onClick={() => update("notifications", n.id, { read: true })}>
                  <div className="semi small">{n.title} {!n.read && <span style={{ display: "inline-block", width: 7, height: 7, borderRadius: 7, background: "var(--primary)", marginLeft: 4 }} />}</div>
                  <div className="small muted">{n.message}</div>
                  <div className="tiny muted" title={fmtDateTime(n.createdAt)}>{timeAgo(n.createdAt)}</div>
                </Link>
                <IconAction icon={n.read ? "mail" : "check"} title={n.read ? "Unread mark" : "Read mark"} onClick={() => update("notifications", n.id, { read: !n.read })} />
                <IconAction icon="trash" title="Delete" danger onClick={() => remove("notifications", n.id)} />
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
