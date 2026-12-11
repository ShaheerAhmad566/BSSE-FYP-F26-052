"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { useParams } from "next/navigation";
import { useStore } from "@/app/_lib/store";
import { EmptyState } from "@/app/_components/ui";
import { RAProvider } from "../_components/context";
import RAShell from "../_components/RAShell";

export default function RestaurantAdminLayout({ children }: { children: ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const { db } = useStore();
  const r = db.restaurants.find((x) => x.id === id);
  if (!r) {
    return <div className="loader"><div className="card"><EmptyState icon="store" title="Restaurant not found" action={<Link className="btn btn-primary" href="/restaurant-admin">Restaurants</Link>} /></div></div>;
  }
  if (r.status === "suspended") {
    return <div className="loader"><div className="card" style={{ maxWidth: 460 }}><EmptyState icon="power" title={`${r.name}'s account is suspended`} text="The panel is disabled. For billing or help, contact DineFlow support." action={<Link className="btn btn-ghost" href="/restaurant-admin">Back</Link>} /></div></div>;
  }
  return (
    <RAProvider key={r.id} restaurant={r}>
      <RAShell>{children}</RAShell>
    </RAProvider>
  );
}
