"use client";
import { PageHeader } from "../_components/ui";
import AnalyticsModule from "../_components/modules/AnalyticsModule";

export default function AnalyticsPage() {
  return (
    <>
      <PageHeader title="Platform Analytics" subtitle="Poore DineFlow platform ki sales, orders aur trends" />
      <AnalyticsModule />
    </>
  );
}
