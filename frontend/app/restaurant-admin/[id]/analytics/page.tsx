"use client";
import AnalyticsModule from "@/app/_components/modules/AnalyticsModule";
import { useRA } from "../../_components/context";
import Guard from "../../_components/Guard";

export default function RAAnalyticsPage() {
  const { restaurant } = useRA();
  return <Guard feature={["analytics"]} perm="viewAnalytics"><AnalyticsModule restaurantId={restaurant.id} /></Guard>;
}
