"use client";
import SettingsForm from "../_components/modules/SettingsForm";

export default function GeneralSettings() {
  return (
    <SettingsForm title="General" subtitle="Basic platform information" fields={[
      { name: "platformName", label: "Platform name", required: true },
      { name: "website", label: "Website / domain", validate: (x: string) => (x && !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(x.replace(/^https?:\/\//, "")) ? "Enter a valid domain (e.g. dineflow.pk)" : "") },
      { name: "supportEmail", label: "Support email", type: "email" },
      { name: "supportPhone", label: "Support phone", type: "tel" },
      { name: "address", label: "Address", full: true },
      { name: "maintenanceMode", label: "Maintenance mode (system disabled for all restaurants)", type: "toggle" },
      { name: "allowSignups", label: "Allow restaurants to sign up themselves", type: "toggle" },
    ]} />
  );
}
