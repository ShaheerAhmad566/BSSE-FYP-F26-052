"use client";
import { useState } from "react";
import { useStore } from "@/app/_lib/store";
import { Badge, Button, Drawer, Field, Textarea, useToast } from "@/app/_components/ui";
import CrudPage from "@/app/_components/data/CrudPage";
import { opts } from "@/app/_components/data/helpers";
import { timeAgo, uid } from "@/app/_lib/utils";
import type { Ticket } from "@/app/_lib/types";
import { useRA } from "../../_components/context";

// Restaurant ↔ DineFlow support
export default function RASupportPage() {
  const { db, update } = useStore();
  const { restaurant: r, role } = useRA();
  const toast = useToast();
  const [openId, setOpenId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const t = db.tickets.find((x) => x.id === openId) ?? null;
  const me = db.staff.find((s) => s.restaurantId === r.id && s.role === role)?.name ?? r.owner;
  return (
    <>
      <CrudPage collection="tickets" itemName="Ticket" module="Support" titleKey="subject" scope={{ restaurantId: r.id }} canEdit={false} canDelete={false}
        defaults={() => ({ number: `TK-${1001 + db.tickets.length}`, restaurantId: r.id, subject: "", category: "Technical", priority: "medium", status: "open", assignee: "", createdAt: new Date().toISOString(), message: "", replies: [] })}
        sortRows={(a: Ticket, b: Ticket) => b.createdAt.localeCompare(a.createdAt)}
        searchKeys={["number", "subject"]}
        filters={[{ key: "status", label: "Status", options: opts(["open", "in-progress", "resolved", "closed"]) }]}
        onRowClick={(x: Ticket) => setOpenId(x.id)}
        columns={[
          { key: "number", label: "Ticket", render: (x: Ticket) => <div><b>{x.number}</b><div className="tiny muted">{timeAgo(x.createdAt)}</div></div> },
          { key: "subject", label: "Subject", render: (x: Ticket) => <div><div className="small semi">{x.subject}</div><div className="tiny muted">{x.category} • {x.replies.length} replies</div></div> },
          { key: "priority", label: "Priority", render: (x: Ticket) => <Badge status={x.priority} /> },
          { key: "status", label: "Status", render: (x: Ticket) => <Badge status={x.status} /> },
        ]}
        extraActions={(x: Ticket) => <Button size="xs" variant="ghost" onClick={() => setOpenId(x.id)}>Open</Button>}
        fields={[
          { name: "subject", label: "Issue / question", required: true, full: true },
          { name: "category", label: "Category", type: "select", options: ["Technical", "Billing", "Menu", "QR / Tables", "Payments", "Feature request", "Other"].map((x) => ({ value: x, label: x })) },
          { name: "priority", label: "Priority", type: "select", options: opts(["low", "medium", "high", "urgent"]) },
          { name: "message", label: "Details", type: "textarea" },
        ]} />
      <Drawer open={!!t} onClose={() => setOpenId(null)} title={t ? `${t.number} — ${t.subject}` : ""}
        footer={t && <>
          {t.status !== "closed" && <Button variant="ghost" onClick={() => { update("tickets", t.id, { status: "closed" }); toast("Close ticket"); }}>Close ticket</Button>}
          <Button icon="send" onClick={() => {
            if (!reply.trim()) return;
            update("tickets", t.id, { replies: [...t.replies, { id: uid("rp"), from: me, message: reply.trim(), at: new Date().toISOString() }], status: t.status === "resolved" || t.status === "closed" ? "open" : t.status }, { action: "Ticket reply", target: t.number, module: "Support" });
            setReply(""); toast("Reply sent");
          }}>Reply</Button>
        </>}>
        {t && (
          <div className="flex col gap16">
            <div className="flex gap8"><Badge status={t.status} /><Badge status={t.priority} /><span className="chip">{t.category}</span></div>
            <div className="chat">
              <div className="bubble me"><div className="tiny semi mb8">Aap</div>{t.message || t.subject}</div>
              {t.replies.map((x) => <div key={x.id} className={`bubble ${x.from === me ? "me" : ""}`}><div className="tiny semi mb8">{x.from} • {timeAgo(x.at)}</div>{x.message}</div>)}
            </div>
            <Field label="Reply"><Textarea value={reply} onChange={setReply} /></Field>
          </div>
        )}
      </Drawer>
    </>
  );
}
