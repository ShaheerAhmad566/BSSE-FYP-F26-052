"use client";
import { PageHeader } from "../_components/ui";
import AnalyticsModule from "../_components/modules/AnalyticsModule";

export default function AnalyticsPage() {
  return (
    <>
      <PageHeader title="Platform Analytics" subtitle="Sales, orders and trends across the whole DineFlow platform" />
      <AnalyticsModule />
    </>
  );
}
