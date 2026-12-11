"use client";
import type { ReactNode } from "react";
import { LinkTabs } from "@/app/_components/ui";
import { useRA } from "../../_components/context";
import Guard from "../../_components/Guard";

export default function RASettingsLayout({ children }: { children: ReactNode }) {
  const { base } = useRA();
  const b = `${base}/settings`;
  return (
    <Guard perm="editSettings">
      <LinkTabs items={[
        { href: b, label: "Restaurant Profile", icon: "store", exact: true },
        { href: `${b}/appearance`, label: "Panel Theme", icon: "palette" },
        { href: `${b}/branding`, label: "Customer Branding", icon: "image" },
        { href: `${b}/receipt`, label: "POS & Receipt", icon: "receipt" },
        { href: `${b}/payments`, label: "Payments", icon: "wallet" },
        { href: `${b}/permissions`, label: "Staff Permissions", icon: "shield" },
      ]} />
      {children}
    </Guard>
  );
}
