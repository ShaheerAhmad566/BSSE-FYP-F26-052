"use client";
import { useCurrentRestaurant } from "../_hooks";
import AgreementsModule from "../../../_components/modules/AgreementsModule";

export default function AgreementTab() {
  const { r } = useCurrentRestaurant();
  return <AgreementsModule restaurantId={r.id} />;
}
