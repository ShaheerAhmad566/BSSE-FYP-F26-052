"use client";
import TablesManager from "@/app/restaurants/[id]/tables/page";
import Guard from "../../_components/Guard";

export default function RATablesPage() {
  return <Guard feature={["qrOrdering", "dineIn"]} perm="manageTables"><TablesManager /></Guard>;
}
