import type { ReactNode } from "react";
import Icon from "./Icon";

export default function EmptyState({ icon = "box", title, text, action }: { icon?: string; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <div className="ic"><Icon name={icon} size={26} /></div>
      <div className="semi" style={{ color: "var(--text)" }}>{title}</div>
      {text && <div className="small mt4">{text}</div>}
      {action && <div className="mt12">{action}</div>}
    </div>
  );
}
