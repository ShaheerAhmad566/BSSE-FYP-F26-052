"use client";
import { useSearchParams } from "next/navigation";
import InvoicesModule from "../_components/modules/InvoicesModule";

export default function BillingPage() {
  const isNew = useSearchParams().get("new") === "1";
  return <InvoicesModule key={String(isNew)} title="Billing & Invoices" autoOpen={isNew} />;
}
