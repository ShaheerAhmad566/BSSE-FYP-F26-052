"use client";
import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function RestaurantAdminHome() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  useEffect(() => { router.replace(`/restaurant-admin/${id}/dashboard`); }, [id, router]);
  return null;
}
