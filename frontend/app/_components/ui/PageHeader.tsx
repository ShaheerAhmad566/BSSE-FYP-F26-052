import Link from "next/link";
import type { ReactNode } from "react";
import Icon from "./Icon";

export default function PageHeader({ title, subtitle, actions, crumbs }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; crumbs?: { label: string; href?: string }[] }) {
  return (
    <div className="page-head">
      <div>
        {crumbs && (
          <div className="crumbs">
            {crumbs.map((c, i) => (
              <span key={i} className="flex center gap4">
                {c.href ? <Link href={c.href}>{c.label}</Link> : <span>{c.label}</span>}
                {i < crumbs.length - 1 && <Icon name="chevronRight" size={12} />}
              </span>
            ))}
          </div>
        )}
        <h2>{title}</h2>
        {subtitle && <div className="muted small mt4">{subtitle}</div>}
      </div>
      {actions && <div className="flex gap8 wrap no-print">{actions}</div>}
    </div>
  );
}
