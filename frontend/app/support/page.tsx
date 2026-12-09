"use client";
import { useState } from "react";
import { useStore } from "../_lib/store";
import { Avatar, Badge, Button, Drawer, Field, Select, StatCard, Textarea, useToast } from "../_components/ui";
import CrudPage from "../_components/data/CrudPage";
import { RestaurantCell, opts, restaurantOptions } from "../_components/data/helpers";
import { fmtDateTime, timeAgo, uid } from "../_lib/utils";
import type { Ticket } from "../_lib/types";

export default function SupportPage() {
  const { db, update } = useStore();
  const toast = useToast();
  const [openId, setOpenId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const t = db.tickets.find((x) => x.id === openId) ?? null;
  const teamOpts = db.team.map((m) => ({ value: m.name, label: m.name }));
  const sendReply = () => {
    if (!t || !reply.trim()) return;
    update("tickets", t.id, { replies: [...t.replies, { id: uid("rp"), from: db.profile.name, message: reply.trim(), at: new Date().toISOString() }], status: t.status === "open" ? "in-progress" : t.status }, { action: "Ticket reply", target: t.number, module: "Support" });
    setReply("");
    toast("Reply bhej diya");
  };
  return (
    <>
      <CrudPage collection="tickets" itemName="Ticket" module="Support" titleKey="subject" title="Support Tickets" subtitle="Restaurants ki complaints aur madad ki requests"
        defaults={() => ({ number: `TK-${1001 + db.tickets.length}`, restaurantId: db.restaurants[0]?.id ?? "", subject: "", category: "Technical", priority: "medium", status: "open", assignee: "", createdAt: new Date().toISOString(), message: "", replies: [] })}
        sortRows={(a: Ticket, b: Ticket) => b.createdAt.localeCompare(a.createdAt)}
        stats={(rows: Ticket[]) => (
          <div className="grid g4">
            <StatCard label="Open" value={rows.filter((x) => x.status === "open").length} icon="ticket" />
            <StatCard label="In progress" value={rows.filter((x) => x.status === "in-progress").length} icon="clock" />
            <StatCard label="Urgent" value={rows.filter((x) => x.priority === "urgent" && x.status !== "resolved" && x.status !== "closed").length} icon="alert" />
            <StatCard label="Resolved" value={rows.filter((x) => x.status === "resolved" || x.status === "closed").length} icon="checkCircle" />
          </div>
        )}
        searchKeys={["number", "subject", "message"]}
        filters={[{ key: "status", label: "Status", options: opts(["open", "in-progress", "resolved", "closed"]) }, { key: "priority", label: "Priority", options: opts(["low", "medium", "high", "urgent"]) }, { key: "restaurantId", label: "Restaurant", options: restaurantOptions(db) }]}
        onRowClick={(x: Ticket) => setOpenId(x.id)}
        columns={[
          { key: "number", label: "Ticket", render: (x: Ticket) => <div><div className="semi">{x.number}</div><div className="tiny muted">{timeAgo(x.createdAt)}</div></div> },
          { key: "subject", label: "Subject", render: (x: Ticket) => <div><div className="small semi">{x.subject}</div><div className="tiny muted">{x.category} • {x.replies.length} replies</div></div> },
          { key: "restaurantId", label: "Restaurant", render: (x: Ticket) => <RestaurantCell id={x.restaurantId} /> },
          { key: "priority", label: "Priority", render: (x: Ticket) => <Badge status={x.priority} /> },
          { key: "assignee", label: "Assignee", render: (x: Ticket) => (x.assignee ? <span className="flex center gap8"><Avatar name={x.assignee} size="sm" />{x.assignee}</span> : <span className="muted">Unassigned</span>) },
          { key: "status", label: "Status", render: (x: Ticket) => <Badge status={x.status} /> },
        ]}
        extraActions={(x: Ticket) => <Button size="xs" variant="ghost" onClick={() => setOpenId(x.id)}>Open</Button>}
        fields={[
          { name: "restaurantId", label: "Restaurant", type: "select", required: true, options: restaurantOptions },
          { name: "category", label: "Category", type: "select", options: ["Technical", "Billing", "Menu", "QR / Tables", "Payments", "Feature request", "Other"].map((x) => ({ value: x, label: x })) },
          { name: "subject", label: "Subject", required: true, full: true },
          { name: "message", label: "Detail", type: "textarea" },
          { name: "priority", label: "Priority", type: "select", options: opts(["low", "medium", "high", "urgent"]) },
          { name: "assignee", label: "Assign to", type: "select", options: teamOpts },
          { name: "status", label: "Status", type: "select", options: opts(["open", "in-progress", "resolved", "closed"]) },
        ]} />

      <Drawer open={!!t} onClose={() => setOpenId(null)} title={t ? `${t.number} — ${t.subject}` : ""}
        footer={t && <>
          {t.status !== "resolved" && <Button variant="outline" icon="check" onClick={() => { update("tickets", t.id, { status: "resolved" }, { action: "Ticket resolve", target: t.number, module: "Support" }); toast("Resolved"); }}>Resolve</Button>}
          <Button icon="send" onClick={sendReply}>Reply</Button>
        </>}>
        {t && (
          <div className="flex col gap16">
            <div className="flex between center"><RestaurantCell id={t.restaurantId} /><span className="tiny muted">{fmtDateTime(t.createdAt)}</span></div>
            <div className="grid g3" style={{ gap: 8 }}>
              <Field label="Status"><Select className="sm" value={t.status} onChange={(v) => update("tickets", t.id, { status: v as Ticket["status"] })} options={opts(["open", "in-progress", "resolved", "closed"])} /></Field>
              <Field label="Priority"><Select className="sm" value={t.priority} onChange={(v) => update("tickets", t.id, { priority: v as Ticket["priority"] })} options={opts(["low", "medium", "high", "urgent"])} /></Field>
              <Field label="Assignee"><Select className="sm" value={t.assignee} placeholder="—" onChange={(v) => update("tickets", t.id, { assignee: v })} options={teamOpts} /></Field>
            </div>
            <div className="chat">
              <div className="bubble"><div className="tiny semi mb8">{db.restaurants.find((r) => r.id === t.restaurantId)?.owner ?? "Restaurant"}</div>{t.message || t.subject}</div>
              {t.replies.map((r) => <div key={r.id} className="bubble me"><div className="tiny semi mb8">{r.from} • {timeAgo(r.at)}</div>{r.message}</div>)}
            </div>
            <Field label="Reply likhein"><Textarea value={reply} onChange={setReply} placeholder="Jawab..." /></Field>
          </div>
        )}
      </Drawer>
    </>
  );
}
