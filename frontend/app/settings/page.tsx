"use client";
import SettingsForm from "../_components/modules/SettingsForm";

export default function GeneralSettings() {
  return (
    <SettingsForm title="General" subtitle="Platform ki basic maloomat" fields={[
      { name: "platformName", label: "Platform naam", required: true },
      { name: "website", label: "Website / domain" },
      { name: "supportEmail", label: "Support email", type: "email" },
      { name: "supportPhone", label: "Support phone", type: "tel" },
      { name: "address", label: "Address", full: true },
      { name: "maintenanceMode", label: "Maintenance mode (sab restaurants ke liye system band)", type: "toggle" },
      { name: "allowSignups", label: "Restaurants khud signup kar sakein", type: "toggle" },
    ]} />
  );
}
