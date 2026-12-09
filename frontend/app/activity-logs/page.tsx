"use client";
import { PageHeader } from "../_components/ui";
import ActivityModule from "../_components/modules/ActivityModule";

export default function ActivityLogsPage() {
  return (
    <>
      <PageHeader title="Activity Logs" subtitle="DineFlow team ne kab kya change kiya — sab record" />
      <ActivityModule />
    </>
  );
}
