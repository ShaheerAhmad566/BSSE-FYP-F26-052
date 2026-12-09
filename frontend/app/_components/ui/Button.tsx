import type { ButtonHTMLAttributes, ReactNode } from "react";
import Icon from "./Icon";
import { cx } from "../../_lib/utils";

type Variant = "primary" | "outline" | "ghost" | "danger" | "soft";
interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "sm" | "xs" | "md";
  icon?: string;
  block?: boolean;
  children?: ReactNode;
}

export default function Button({ variant = "primary", size = "md", icon, block, className, children, type = "button", ...rest }: Props) {
  return (
    <button type={type} className={cx("btn", `btn-${variant}`, size !== "md" && `btn-${size}`, block && "btn-block", className)} {...rest}>
      {icon && <Icon name={icon} size={size === "md" ? 16 : 14} />}
      {children}
    </button>
  );
}

export function IconAction({ icon, title, onClick, danger }: { icon: string; title: string; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" className={cx("act", danger && "danger")} title={title} aria-label={title} onClick={(e) => { e.stopPropagation(); onClick(); }}>
      <Icon name={icon} size={16} />
    </button>
  );
}
