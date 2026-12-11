"use client";
import { useState } from "react";
import { useStore } from "../../_lib/store";
import { Badge, Button, Modal, StatCard, useToast } from "../ui";
import CrudPage from "../data/CrudPage";
import { RestaurantCell, opts, restaurantOptions } from "../data/helpers";
import { fmtDate, money, todayISO } from "../../_lib/utils";
import type { Invoice } from "../../_lib/types";

export default function InvoicesModule({ restaurantId, title, autoOpen }: { restaurantId?: string; title?: string; autoOpen?: boolean }) {
  const { db, update } = useStore();
  const toast = useToast();
  const [view, setView] = useState<Invoice | null>(null);
  const sym = db.settings.currencySymbol;
  const rows = restaurantId ? db.invoices.filter((i) => i.restaurantId === restaurantId) : db.invoices;
  const sum = (st: string) => rows.filter((i) => i.status === st).reduce((s, i) => s + i.amount, 0);
  const r = view ? db.restaurants.find((x) => x.id === view.restaurantId) : null;
  return (
    <>
      <CrudPage collection="invoices" itemName="Invoice" module="Billing" titleKey="number" scope={restaurantId ? { restaurantId } : undefined}
        title={title} subtitle={title ? "Restaurant subscription invoices and payments" : undefined}
        startCreating={autoOpen}
        defaults={() => {
          const rid = restaurantId ?? db.restaurants[0]?.id ?? "";
          const plan = db.plans.find((p) => p.id === db.restaurants.find((x) => x.id === rid)?.planId);
          return { restaurantId: rid, planId: plan?.id ?? "", number: `DF-INV-${100 + db.invoices.length + 1}`, amount: plan?.price ?? 0, issueDate: todayISO(), dueDate: todayISO(10), status: "unpaid", notes: "" };
        }}
        stats={() => (
          <div className="grid g4">
            <StatCard label="Paid" value={money(sum("paid"), sym)} icon="checkCircle" />
            <StatCard label="Unpaid" value={money(sum("unpaid"), sym)} icon="clock" />
            <StatCard label="Overdue" value={money(sum("overdue"), sym)} icon="alert" />
            <StatCard label="Invoices" value={rows.length} icon="receipt" />
          </div>
        )}
        searchKeys={["number", "notes"]}
        filters={[{ key: "status", label: "Status", options: opts(["paid", "unpaid", "overdue", "cancelled"]) }, ...(restaurantId ? [] : [{ key: "restaurantId", label: "Restaurant", options: restaurantOptions(db) }])]}
        columns={[
          { key: "number", label: "Invoice", render: (i: Invoice) => <b>{i.number}</b> },
          ...(restaurantId ? [] : [{ key: "restaurantId", label: "Restaurant", render: (i: Invoice) => <RestaurantCell id={i.restaurantId} /> }]),
          { key: "planId", label: "Plan", render: (i: Invoice) => db.plans.find((p) => p.id === i.planId)?.name ?? "—" },
          { key: "amount", label: "Amount", render: (i: Invoice) => <b>{money(i.amount, sym)}</b> },
          { key: "issueDate", label: "Issued", render: (i: Invoice) => fmtDate(i.issueDate) },
          { key: "dueDate", label: "Due", render: (i: Invoice) => fmtDate(i.dueDate) },
          { key: "status", label: "Status", render: (i: Invoice) => <Badge status={i.status} /> },
        ]}
        onRowClick={(i: Invoice) => setView(i)}
        extraActions={(i: Invoice) => (<>
          {i.status !== "paid" && <Button size="xs" variant="soft" onClick={() => { update("invoices", i.id, { status: "paid" }, { action: "Marked invoice as paid", target: i.number, module: "Billing" }); toast("Marked as paid"); }}>Mark paid</Button>}
          <Button size="xs" variant="ghost" onClick={() => setView(i)}>View</Button>
        </>)}
        fields={[
          ...(restaurantId ? [] : [{ name: "restaurantId", label: "Restaurant", type: "select" as const, required: true, options: restaurantOptions }]),
          { name: "number", label: "Invoice number", required: true },
          { name: "planId", label: "Plan", type: "select", options: (d) => d.plans.map((p) => ({ value: p.id, label: p.name })) },
          { name: "amount", label: `Amount (${sym})`, type: "number", required: true, min: 1 },
          { name: "issueDate", label: "Issue date", type: "date" },
          { name: "dueDate", label: "Due date", type: "date" },
          { name: "status", label: "Status", type: "select", options: opts(["paid", "unpaid", "overdue", "cancelled"]) },
          { name: "notes", label: "Notes", type: "textarea" },
        ]} />
      <Modal open={!!view} onClose={() => setView(null)} title={`Invoice ${view?.number}`} size="lg"
        footer={<><Button variant="ghost" onClick={() => setView(null)}>Close</Button><Button icon="printer" onClick={() => window.print()}>Print</Button></>}>
        {view && r && (
          <div style={{ padding: 8 }}>
            <div className="flex between">
              <div><div className="h2 text-primary">{db.settings.platformName}</div><div className="small muted">{db.settings.address}<br />{db.settings.supportEmail}</div></div>
              <div className="right"><div className="h3">INVOICE</div><div className="small">{view.number}</div><Badge status={view.status} /></div>
            </div>
            <div className="divider" />
            <div className="flex between small">
              <div><div className="muted">Bill to</div><b>{r.name}</b><div>{r.owner}</div><div>{r.address}</div></div>
              <div className="right"><div>Issue: {fmtDate(view.issueDate)}</div><div>Due: {fmtDate(view.dueDate)}</div></div>
            </div>
            <div className="table-wrap mt16"><table className="tbl" style={{ minWidth: 0 }}>
              <thead><tr><th>Description</th><th style={{ textAlign: "right" }}>Amount</th></tr></thead>
              <tbody><tr><td>{db.plans.find((p) => p.id === view.planId)?.name} subscription</td><td className="right">{money(view.amount, sym)}</td></tr>
                <tr><td className="bold">Total</td><td className="right bold">{money(view.amount, sym)}</td></tr></tbody>
            </table></div>
            {view.notes && <p className="small muted mt12">{view.notes}</p>}
          </div>
        )}
      </Modal>
    </>
  );
}
