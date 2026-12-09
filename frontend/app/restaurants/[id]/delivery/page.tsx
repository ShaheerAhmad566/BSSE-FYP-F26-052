"use client";
import { useCurrentRestaurant } from "../_hooks";
import DeliveryModule from "../../../_components/modules/DeliveryModule";

export default function DeliveryTab() {
  const { r } = useCurrentRestaurant();
  return <DeliveryModule restaurantId={r.id} />;
}
