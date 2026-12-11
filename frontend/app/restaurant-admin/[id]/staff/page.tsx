"use client";
import StaffManager from "@/app/restaurants/[id]/staff/page";
import Guard from "../../_components/Guard";

export default function RAStaffPage() {
  return <Guard perm="manageStaff"><StaffManager /></Guard>;
}
