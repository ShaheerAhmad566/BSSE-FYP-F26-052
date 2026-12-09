"use client";
import { useCurrentRestaurant } from "../_hooks";
import ReservationsModule from "../../../_components/modules/ReservationsModule";

export default function ReservationsTab() {
  const { r } = useCurrentRestaurant();
  return <ReservationsModule restaurantId={r.id} />;
}
