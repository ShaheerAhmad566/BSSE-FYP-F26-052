"use client";
import ReservationsModule from "@/app/_components/modules/ReservationsModule";
import { useRA } from "../../_components/context";
import Guard from "../../_components/Guard";

export default function RAReservationsPage() {
  const { restaurant } = useRA();
  return <Guard feature={["reservations"]} perm="manageReservations"><ReservationsModule restaurantId={restaurant.id} /></Guard>;
}
