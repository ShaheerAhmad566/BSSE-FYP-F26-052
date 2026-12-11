"use client";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/app/_lib/store";
import { Button, EmptyState, useToast } from "@/app/_components/ui";
import { FEATURES } from "@/app/_lib/features";
import { uid } from "@/app/_lib/utils";
import { useRA } from "./context";

// Page tabhi dikhe jab feature ON ho (Super Admin) aur role ke paas permission ho
export default function Guard({ feature, perm, children }: { feature?: string[]; perm?: string; children: ReactNode }) {
  const { has, can, restaurant, base, role } = useRA();
  const { add, db } = useStore();
  const router = useRouter();
  const toast = useToast();
  if (!has(feature)) {
    const names = (feature ?? []).map((k) => FEATURES.find((f) => f.key === k)?.label ?? k).join(" / ");
    const requested = db.tickets.some((t) => t.restaurantId === restaurant.id && t.subject.includes(names) && t.status !== "closed");
    return (
      <div className="card">
        <EmptyState icon="lock" title={`${names} is not included in your plan`} text="This module is enabled by the DineFlow team. Send a request and they will activate it for you."
          action={<div className="flex gap8" style={{ justifyContent: "center" }}>
            <Button disabled={requested} icon="send" onClick={() => {
              add("tickets", { id: uid("tk"), number: `TK-${1001 + db.tickets.length}`, restaurantId: restaurant.id, subject: `Feature request: ${names}`, category: "Feature request", priority: "medium", status: "open", assignee: "", createdAt: new Date().toISOString(), message: `${restaurant.name} needs the "${names}" module.`, replies: [] },
                { action: "Sent feature request", target: `${restaurant.name} / ${names}`, module: "Restaurant Panel" });
              toast("Request sent to the DineFlow team");
            }}>{requested ? "Request already sent" : "Request activation"}</Button>
            <Button variant="ghost" onClick={() => router.push(`${base}/plan`)}>View plan</Button>
          </div>} />
      </div>
    );
  }
  if (!can(perm)) {
    return <div className="card"><EmptyState icon="shield" title="No access for this role" text={`The "${role}" role does not have permission to open this page. Contact the owner.`} /></div>;
  }
  return <>{children}</>;
}
