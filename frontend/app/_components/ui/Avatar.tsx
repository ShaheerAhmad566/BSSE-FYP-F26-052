/* eslint-disable @next/next/no-img-element */ // images data-URL / external QR hain, next/image ki zaroorat nahi
import { cx, initials } from "../../_lib/utils";

const COLORS = ["#E8603C", "#7C3AED", "#0284C7", "#16A34A", "#DB2777", "#CA8A04", "#0D9488", "#9333EA", "#C2410C"];
function colorFor(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length];
}

export default function Avatar({ name, src, size, square, color, online }: { name: string; src?: string; size?: "sm" | "lg" | "xl"; square?: boolean; color?: string; online?: boolean }) {
  return (
    <span className={cx(online && "online")} style={{ display: "inline-flex" }}>
      <span className={cx("avatar", size, square && "sq")} style={{ background: src ? "#fff" : color ?? colorFor(name) }}>
        {src ? <img src={src} alt={name} /> : initials(name)}
      </span>
    </span>
  );
}
