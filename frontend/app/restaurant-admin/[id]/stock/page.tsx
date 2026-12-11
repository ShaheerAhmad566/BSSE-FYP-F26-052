"use client";
import StockModule from "@/app/_components/modules/StockModule";
import { useRA } from "../../_components/context";
import Guard from "../../_components/Guard";

export default function RAStockPage() {
  const { restaurant } = useRA();
  return <Guard feature={["stock"]} perm="manageStock"><StockModule restaurantId={restaurant.id} /></Guard>;
}
