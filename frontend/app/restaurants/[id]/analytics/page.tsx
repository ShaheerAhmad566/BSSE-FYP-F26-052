"use client";
import { useCurrentRestaurant } from "../_hooks";
import AnalyticsModule from "../../../_components/modules/AnalyticsModule";

export default function AnalyticsTab() {
  const { r } = useCurrentRestaurant();
  return <AnalyticsModule restaurantId={r.id} />;
}
