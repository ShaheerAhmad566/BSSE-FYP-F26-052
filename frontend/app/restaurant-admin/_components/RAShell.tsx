"use client";
import { useEffect, useState, type ReactNode } from "react";
import { cx } from "@/app/_lib/utils";
import { useRA } from "./context";
import { themeVars } from "./theme";
import RASidebar from "./RASidebar";
import RATopbar from "./RATopbar";

// Restaurant Admin Panel ka layout — owner ki chuni hui theme poore panel pe lagti hai
export default function RAShell({ children }: { children: ReactNode }) {
  const { theme, restaurant } = useRA();
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => { document.title = `${restaurant.name} — Restaurant Panel`; }, [restaurant.name]);
  return (
    <div className={cx("ra-root", theme.dark && "dark")} style={themeVars(theme)}>
      <div className="shell">
        <RASidebar collapsed={collapsed} open={open} onToggle={() => setCollapsed((c) => !c)} onClose={() => setOpen(false)} />
        <main className="main">
          <RATopbar onMenu={() => setOpen(true)} />
          <div className="content">{children}</div>
        </main>
      </div>
    </div>
  );
}
