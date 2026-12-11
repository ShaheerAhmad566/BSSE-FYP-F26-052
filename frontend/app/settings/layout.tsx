"use client";
import type { ReactNode } from "react";
import { LinkTabs, PageHeader } from "../_components/ui";

const TABS = [
  { href: "/settings", label: "General", icon: "settings", exact: true },
  { href: "/settings/localization", label: "Localization", icon: "language" },
  { href: "/settings/tax", label: "Tax & Charges", icon: "percent" },
  { href: "/settings/qr", label: "QR Settings", icon: "qr" },
  { href: "/settings/templates", label: "Email / SMS", icon: "mail" },
  { href: "/settings/security", label: "Security", icon: "shield" },
  { href: "/settings/api-keys", label: "API Keys", icon: "key" },
  { href: "/settings/backup", label: "Backup & Data", icon: "database" },
];

export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PageHeader title="Platform Settings" subtitle="Settings for the entire DineFlow platform" />
      <LinkTabs items={TABS} />
      {children}
    </>
  );
}
