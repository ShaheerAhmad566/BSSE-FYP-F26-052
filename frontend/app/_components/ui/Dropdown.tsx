"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Icon from "./Icon";
import { cx } from "../../_lib/utils";

export interface DDItem { label: string; icon?: string; onClick: () => void; danger?: boolean; hidden?: boolean }

export default function Dropdown({ trigger, items, children, width }: { trigger: ReactNode; items?: DDItem[]; children?: (close: () => void) => ReactNode; width?: number }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);
  const close = () => setOpen(false);
  return (
    <div className="dd" ref={ref}>
      <div onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}>{trigger}</div>
      {open && (
        <div className="dd-menu" style={width ? { width } : undefined} onClick={(e) => e.stopPropagation()}>
          {children ? children(close) : items?.filter((i) => !i.hidden).map((i) => (
            <button key={i.label} type="button" className={cx("dd-item", i.danger && "danger")} onClick={() => { close(); i.onClick(); }}>
              {i.icon && <Icon name={i.icon} size={15} />}{i.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
