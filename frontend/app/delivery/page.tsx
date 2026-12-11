"use client";
import { PageHeader } from "../_components/ui";
import DeliveryModule from "../_components/modules/DeliveryModule";

export default function DeliveryPage() {
  return (
    <>
      <PageHeader title="Delivery & Riders" subtitle="Deliveries, riders and live tracking across all restaurants" />
      <DeliveryModule />
    </>
  );
}
