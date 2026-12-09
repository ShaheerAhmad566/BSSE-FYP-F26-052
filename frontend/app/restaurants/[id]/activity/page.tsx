"use client";
import { useCurrentRestaurant } from "../_hooks";
import ActivityModule from "../../../_components/modules/ActivityModule";

export default function ActivityTab() {
  const { r } = useCurrentRestaurant();
  return <ActivityModule match={r.name} />;
}
