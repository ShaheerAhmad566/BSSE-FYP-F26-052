"use client";
import ActivityModule from "@/app/_components/modules/ActivityModule";
import { useRA } from "../../_components/context";
import Guard from "../../_components/Guard";

export default function RAActivityPage() {
  const { restaurant } = useRA();
  return <Guard perm="editSettings"><ActivityModule match={restaurant.name} /></Guard>;
}
