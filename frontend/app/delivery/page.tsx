"use client";
import { PageHeader } from "../_components/ui";
import DeliveryModule from "../_components/modules/DeliveryModule";

export default function DeliveryPage() {
  return (
    <>
      <PageHeader title="Delivery & Riders" subtitle="Saare restaurants ki deliveries, riders aur live tracking" />
      <DeliveryModule />
    </>
  );
}
