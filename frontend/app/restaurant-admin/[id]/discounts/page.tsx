"use client";
import DiscountsManager from "@/app/restaurants/[id]/discounts/page";
import Guard from "../../_components/Guard";

export default function RADiscountsPage() {
  return <Guard feature={["discounts"]} perm="manageDiscounts"><DiscountsManager /></Guard>;
}
