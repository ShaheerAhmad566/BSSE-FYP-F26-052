"use client";
import { useParams } from "next/navigation";
import { useStore } from "../../_lib/store";
import type { Restaurant } from "../../_lib/types";

// Har tab page mein current restaurant lene ke liye
export function useCurrentRestaurant(): { id: string; r: Restaurant } {
  const params = useParams<{ id: string }>();
  const { db } = useStore();
  const id = String(params.id);
  const r = db.restaurants.find((x) => x.id === id) as Restaurant; // layout guarantee karta hai ke restaurant mojood hai
  return { id, r };
}
