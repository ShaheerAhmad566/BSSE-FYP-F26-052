import type { CSSProperties } from "react";
import type { Theme } from "@/app/_lib/types";

// Theme ke 6 base colors → CSS variables. Baqi shades globals.css (.ra-root) mein color-mix se bante hain.
export function themeVars(t: Theme): CSSProperties {
  return {
    "--primary": t.primary,
    "--accent": t.accent,
    "--bg": t.background,
    "--surface": t.surface,
    "--text": t.text,
    "--radius": `${Math.max(6, t.radius)}px`,
    "--font": `"${t.font}", "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif`,
  } as CSSProperties;
}
