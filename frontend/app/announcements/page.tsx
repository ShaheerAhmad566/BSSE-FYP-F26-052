"use client";
import { useSearchParams } from "next/navigation";
import { useStore } from "../_lib/store";
import { Badge, Button, useToast } from "../_components/ui";
import CrudPage from "../_components/data/CrudPage";
import { opts, restaurantOptions } from "../_components/data/helpers";
import { fmtDate, fmtDateTime, uid } from "../_lib/utils";
import type { Announcement } from "../_lib/types";

export default function AnnouncementsPage() {
  const { update, mutate } = useStore();
  const toast = useToast();
  const isNew = useSearchParams().get("new") === "1";
  const sendNow = (a: Announcement) => {
    update("announcements", a.id, { status: "sent", createdAt: new Date().toISOString() }, { action: "Announcement bheja", target: a.title, module: "Announcements" });
    mutate((d) => ({ ...d, notifications: [{ id: uid("nt"), title: "Announcement bheja gaya", message: a.title, type: "success", read: false, createdAt: new Date().toISOString(), link: "/announcements" }, ...d.notifications] }));
    toast(`"${a.title}" bhej diya gaya`);
  };
  return (
    <CrudPage key={String(isNew)} startCreating={isNew} collection="announcements" itemName="Announcement" module="Announcements" titleKey="title" title="Announcements" subtitle="Restaurants ko updates, maintenance notices aur naye features ki khabar"
      defaults={() => ({ title: "", message: "", audience: "All restaurants", restaurants: [], channel: "In-app", status: "draft", scheduledAt: "", createdAt: new Date().toISOString() })}
      searchKeys={["title", "message"]}
      filters={[{ key: "status", label: "Status", options: opts(["draft", "scheduled", "sent"]) }]}
      columns={[
        { key: "title", label: "Announcement", render: (a: Announcement) => <div><div className="semi">{a.title}</div><div className="tiny muted ellipsis" style={{ maxWidth: 320 }}>{a.message}</div></div> },
        { key: "audience", label: "Audience", render: (a: Announcement) => a.audience === "Selected" ? `${a.restaurants.length} restaurants` : a.audience },
        { key: "channel", label: "Channel" },
        { key: "createdAt", label: "Date", render: (a: Announcement) => <span className="small">{a.status === "scheduled" ? `📅 ${fmtDate(a.scheduledAt)}` : fmtDateTime(a.createdAt)}</span> },
        { key: "status", label: "Status", render: (a: Announcement) => <Badge status={a.status} /> },
      ]}
      extraActions={(a: Announcement) => a.status !== "sent" ? <Button size="xs" variant="soft" icon="send" onClick={() => sendNow(a)}>Send now</Button> : null}
      fields={[
        { name: "title", label: "Title", required: true, full: true },
        { name: "message", label: "Message", type: "textarea", required: true },
        { name: "audience", label: "Audience", type: "select", options: ["All restaurants", "Live restaurants", "Selected"].map((x) => ({ value: x, label: x })) },
        { name: "channel", label: "Channel", type: "select", options: ["In-app", "In-app + SMS", "In-app + Email", "Email"].map((x) => ({ value: x, label: x })) },
        { name: "restaurants", label: "Restaurants", type: "multiselect", options: restaurantOptions, hidden: (v) => v.audience !== "Selected" },
        { name: "status", label: "Status", type: "select", options: opts(["draft", "scheduled", "sent"]) },
        { name: "scheduledAt", label: "Schedule date", type: "date", hidden: (v) => v.status !== "scheduled" },
      ]}
      modalSize="lg" />
  );
}
