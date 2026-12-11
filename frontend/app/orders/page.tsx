"use client";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "../_components/ui";
import OrdersModule from "../_components/modules/OrdersModule";

export default function OrdersPage() {
  const q = useSearchParams().get("q") ?? "";
  return (
    <>
      <PageHeader title="Orders Monitor" subtitle="Orders across all restaurants — live status, payments and details" />
      <OrdersModule key={q} initialQuery={q} />
    </>
  );
}
