"use client";
import { useCurrentRestaurant } from "../_hooks";
import OrdersModule from "../../../_components/modules/OrdersModule";

export default function OrdersTab() {
  const { r } = useCurrentRestaurant();
  return <OrdersModule restaurantId={r.id} />;
}
