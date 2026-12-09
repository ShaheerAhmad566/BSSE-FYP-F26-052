"use client";
import { useCurrentRestaurant } from "../_hooks";
import StockModule from "../../../_components/modules/StockModule";

export default function StockTab() {
  const { r } = useCurrentRestaurant();
  return <StockModule restaurantId={r.id} />;
}
