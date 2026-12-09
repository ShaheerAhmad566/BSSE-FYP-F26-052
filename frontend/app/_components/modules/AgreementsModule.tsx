"use client";
import { useStore } from "../../_lib/store";
import { Badge, Button, StatCard, useToast } from "../ui";
import CrudPage from "../data/CrudPage";
import { RestaurantCell, opts, restaurantOptions } from "../data/helpers";
import { fmtDate, todayISO } from "../../_lib/utils";
import type { Agreement } from "../../_lib/types";

export default function AgreementsModule({ restaurantId, title }: { restaurantId?: string; title?: string }) {
  const { db, update } = useStore();
  const toast = useToast();
  const rows = restaurantId ? db.agreements.filter((a) => a.restaurantId === restaurantId) : db.agreements;
  const soon = (a: Agreement) => a.status === "signed" && a.endDate <= todayISO(15);
  return (
    <CrudPage collection="agreements" itemName="Agreement" module="Agreements" titleKey="title" scope={restaurantId ? { restaurantId } : undefined}
      title={title} subtitle={title ? "Har restaurant ka Collaboration & Software Use Agreement" : undefined}
      defaults={{ restaurantId: restaurantId ?? db.restaurants[0]?.id ?? "", title: "Restaurant Collaboration & Software Use Agreement", version: "v2", startDate: todayISO(), endDate: todayISO(365), status: "draft", signedBy: "", fileName: "", freeUse: true }}
      stats={() => (
        <div className="grid g4">
          <StatCard label="Signed" value={rows.filter((a) => a.status === "signed").length} icon="fileSign" />
          <StatCard label="Sent / Draft" value={rows.filter((a) => a.status === "sent" || a.status === "draft").length} icon="send" />
          <StatCard label="Expiring (15 din)" value={rows.filter(soon).length} icon="clock" />
          <StatCard label="Free use" value={rows.filter((a) => a.freeUse).length} icon="checkCircle" />
        </div>
      )}
      searchKeys={["title", "signedBy", "fileName"]}
      filters={[{ key: "status", label: "Status", options: opts(["draft", "sent", "signed", "expired"]) }]}
      columns={[
        ...(restaurantId ? [] : [{ key: "restaurantId", label: "Restaurant", render: (a: Agreement) => <RestaurantCell id={a.restaurantId} /> }]),
        { key: "title", label: "Agreement", render: (a: Agreement) => <div><div className="semi small">{a.title}</div><div className="tiny muted">{a.version} • {a.fileName || "file upload nahi"}</div></div> },
        { key: "startDate", label: "Period", render: (a: Agreement) => <span className="small">{fmtDate(a.startDate)} → {fmtDate(a.endDate)}</span> },
        { key: "freeUse", label: "Free use", render: (a: Agreement) => (a.freeUse ? <Badge tone="green">Free</Badge> : <Badge tone="gray">Paid</Badge>) },
        { key: "signedBy", label: "Signed by", render: (a: Agreement) => a.signedBy || "—" },
        { key: "status", label: "Status", render: (a: Agreement) => <>{<Badge status={a.status} />} {soon(a) && <Badge tone="orange">Expiring</Badge>}</> },
      ]}
      extraActions={(a: Agreement) => (<>
        {a.status === "draft" && <Button size="xs" variant="soft" onClick={() => { update("agreements", a.id, { status: "sent" }, { action: "Agreement bheja", target: a.title, module: "Agreements" }); toast("Agreement bhej diya"); }}>Send</Button>}
        {a.status === "sent" && <Button size="xs" variant="soft" onClick={() => { update("agreements", a.id, { status: "signed", signedBy: db.restaurants.find((r) => r.id === a.restaurantId)?.owner ?? "" }, { action: "Agreement signed", target: a.title, module: "Agreements" }); toast("Signed mark ho gaya"); }}>Mark signed</Button>}
        {a.status === "signed" && soon(a) && <Button size="xs" variant="soft" onClick={() => { const d = new Date(a.endDate); d.setFullYear(d.getFullYear() + 1); update("agreements", a.id, { endDate: d.toISOString().slice(0, 10) }, { action: "Agreement renew kiya", target: a.title, module: "Agreements" }); toast("1 saal renew ho gaya"); }}>Renew</Button>}
      </>)}
      fields={[
        ...(restaurantId ? [] : [{ name: "restaurantId", label: "Restaurant", type: "select" as const, required: true, options: restaurantOptions }]),
        { name: "title", label: "Title", required: true, full: true },
        { name: "version", label: "Version" },
        { name: "status", label: "Status", type: "select", options: opts(["draft", "sent", "signed", "expired"]) },
        { name: "startDate", label: "Start date", type: "date" },
        { name: "endDate", label: "End date", type: "date" },
        { name: "signedBy", label: "Signed by" },
        { name: "freeUse", label: "Free use (collaboration)", type: "toggle" },
        { name: "fileName", label: "Signed copy", type: "file" },
      ]} />
  );
}
