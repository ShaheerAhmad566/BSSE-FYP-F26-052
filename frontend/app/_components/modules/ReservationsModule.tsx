"use client";
import { useStore } from "../../_lib/store";
import { Badge, Button, StatCard, useToast } from "../ui";
import CrudPage from "../data/CrudPage";
import { RestaurantCell, opts, restaurantOptions } from "../data/helpers";
import { fmtDate, todayISO } from "../../_lib/utils";
import type { Reservation } from "../../_lib/types";

export default function ReservationsModule({ restaurantId, title }: { restaurantId?: string; title?: string }) {
  const { db, update } = useStore();
  const toast = useToast();
  const rows = restaurantId ? db.reservations.filter((x) => x.restaurantId === restaurantId) : db.reservations;
  const today = todayISO();
  return (
    <CrudPage collection="reservations" itemName="Reservation" module="Reservations" titleKey="customer" scope={restaurantId ? { restaurantId } : undefined}
      title={title} subtitle={title ? "Table bookings across all restaurants" : undefined}
      defaults={{ restaurantId: restaurantId ?? db.restaurants[0]?.id ?? "", customer: "", phone: "", guests: 2, date: today, time: "20:00", table: "", status: "confirmed", notes: "" }}
      sortRows={(a: Reservation, b: Reservation) => (a.date + a.time).localeCompare(b.date + b.time)}
      stats={() => (
        <div className="grid g4">
          <StatCard label="Today's bookings" value={rows.filter((r) => r.date === today).length} icon="calendar" />
          <StatCard label="Upcoming" value={rows.filter((r) => r.date >= today && ["confirmed", "pending"].includes(r.status)).length} icon="clock" />
          <StatCard label="Pending approval" value={rows.filter((r) => r.status === "pending").length} icon="alert" />
          <StatCard label="Total guests (upcoming)" value={rows.filter((r) => r.date >= today && r.status !== "cancelled").reduce((s, r) => s + r.guests, 0)} icon="users" />
        </div>
      )}
      searchKeys={["customer", "phone", "table"]}
      filters={[
        ...(restaurantId ? [] : [{ key: "restaurantId", label: "Restaurant", options: restaurantOptions(db) }]),
        { key: "status", label: "Status", options: opts(["pending", "confirmed", "seated", "cancelled", "no-show"]) },
      ]}
      columns={[
        { key: "customer", label: "Customer", render: (r: Reservation) => <div><div className="semi">{r.customer}</div><div className="tiny muted">{r.phone}</div></div> },
        ...(restaurantId ? [] : [{ key: "restaurantId", label: "Restaurant", render: (r: Reservation) => <RestaurantCell id={r.restaurantId} /> }]),
        { key: "date", label: "Date & time", render: (r: Reservation) => <span>{fmtDate(r.date)} • {r.time}</span>, value: (r: Reservation) => r.date + r.time },
        { key: "guests", label: "Guests" },
        { key: "table", label: "Table" },
        { key: "status", label: "Status", render: (r: Reservation) => <Badge status={r.status} /> },
      ]}
      extraActions={(r: Reservation) => r.status === "pending" ? (
        <Button size="xs" variant="soft" onClick={() => { update("reservations", r.id, { status: "confirmed" }); toast("Booking confirm"); }}>Confirm</Button>
      ) : null}
      fields={[
        ...(restaurantId ? [] : [{ name: "restaurantId", label: "Restaurant", type: "select" as const, required: true, options: restaurantOptions }]),
        { name: "customer", label: "Customer name", required: true },
        { name: "phone", label: "Phone", type: "tel" },
        { name: "guests", label: "Guests", type: "number", min: 1, max: 100 },
        { name: "date", label: "Date", type: "date", required: true },
        { name: "time", label: "Time", type: "time", required: true },
        { name: "table", label: "Table", type: "select", options: (d, v) => d.tables.filter((t) => t.restaurantId === (restaurantId ?? v.restaurantId)).map((t) => ({ value: t.number, label: `${t.number} (${t.capacity} seats)` })) },
        { name: "status", label: "Status", type: "select", options: opts(["pending", "confirmed", "seated", "cancelled", "no-show"]) },
        { name: "notes", label: "Notes", type: "textarea" },
      ]} />
  );
}
