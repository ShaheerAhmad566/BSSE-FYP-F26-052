"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "./Icon";
import { cx } from "../../_lib/utils";

export interface TabItem { href: string; label: string; icon?: string; exact?: boolean }

export function LinkTabs({ items }: { items: TabItem[] }) {
  const path = usePathname();
  return (
    <div className="tabs no-print">
      {items.map((t) => {
        const on = t.exact ? path === t.href : path === t.href || path.startsWith(t.href + "/");
        return (
          <Link key={t.href} href={t.href} className={cx("tab", on && "on")}>
            {t.icon && <Icon name={t.icon} size={15} />}{t.label}
          </Link>
        );
      })}
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { value: T; label: string; icon?: string; count?: number }[] }) {
  return (
    <div className="tabs">
      {items.map((t) => (
        <button key={t.value} type="button" className={cx("tab", value === t.value && "on")} onClick={() => onChange(t.value)}>
          {t.icon && <Icon name={t.icon} size={15} />}{t.label}
          {t.count !== undefined && <span className="badge gray" style={{ padding: "0 6px" }}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Seg<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { value: T; label: string }[] }) {
  return (
    <div className="seg">
      {items.map((i) => <button type="button" key={i.value} className={cx(value === i.value && "on")} onClick={() => onChange(i.value)}>{i.label}</button>)}
    </div>
  );
}
