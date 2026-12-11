"use client";
import DeliveryModule from "@/app/_components/modules/DeliveryModule";
import { useRA } from "../../_components/context";
import Guard from "../../_components/Guard";

export default function RADeliveryPage() {
  const { restaurant } = useRA();
  return <Guard feature={["delivery", "riderApp"]} perm="manageDelivery"><DeliveryModule restaurantId={restaurant.id} /></Guard>;
}
