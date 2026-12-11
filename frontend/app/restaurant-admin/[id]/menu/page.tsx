"use client";
import MenuManager from "@/app/restaurants/[id]/menu/page";
import Guard from "../../_components/Guard";

// Super Admin wala hi Menu manager — categories, items, variants, availability, templates
export default function RAMenuPage() {
  return <Guard perm="manageMenu"><MenuManager /></Guard>;
}
