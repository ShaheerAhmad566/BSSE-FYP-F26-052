"use client";
import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  // Restaurant Admin Panel ka apna shell hai (app/restaurant-admin)
  if (path.startsWith("/restaurant-admin") || path.startsWith("/cam/")) return <>{children}</>;
  return (
    <div className="shell">
      <Sidebar collapsed={collapsed} open={open} onToggle={() => setCollapsed((c) => !c)} onClose={() => setOpen(false)} />
      <main className="main">
        <Topbar onMenu={() => setOpen(true)} />
        <div className="content">{children}</div>
      </main>
    </div>
  );
}
