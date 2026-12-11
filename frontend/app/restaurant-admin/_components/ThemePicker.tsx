"use client";
import { useStore } from "@/app/_lib/store";
import { Dropdown, Icon, useToast } from "@/app/_components/ui";
import { cx } from "@/app/_lib/utils";
import { useRA } from "./context";

// Change the whole panel theme from the topbar in one click (30 themes)
export function ThemeGrid({ onPick, compact }: { onPick?: () => void; compact?: boolean }) {
  const { db, update } = useStore();
  const { restaurant, theme } = useRA();
  const toast = useToast();
  return (
    <div className="ra-theme-grid" style={{ gridTemplateColumns: compact ? "repeat(3, 1fr)" : undefined }}>
      {db.themes.map((t) => (
        <button key={t.id} type="button" className={cx("ra-theme", t.id === theme.id && "on")} title={t.name}
          onClick={() => {
            update("restaurants", restaurant.id, { panelThemeId: t.id }, { action: "Changed panel theme", target: `${restaurant.name} → ${t.name}`, module: "Restaurant Panel" });
            toast(`Theme: ${t.name}`);
            onPick?.();
          }}>
          <span className="sw" style={{ background: `linear-gradient(135deg, ${t.primary} 0 50%, ${t.accent} 50% 100%)`, borderColor: t.background }} />
          <span className="nm">{t.name}</span>
          {t.id === theme.id && <Icon name="check" size={12} stroke={3} />}
        </button>
      ))}
    </div>
  );
}

export default function ThemePicker() {
  return (
    <Dropdown width={330} trigger={<button className="icon-btn" title="Panel theme"><Icon name="palette" /></button>}>
      {(close) => (
        <div>
          <div className="semi small" style={{ padding: "4px 6px 8px" }}>Panel Theme</div>
          <ThemeGrid compact onPick={close} />
        </div>
      )}
    </Dropdown>
  );
}
