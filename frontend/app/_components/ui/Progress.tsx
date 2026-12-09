import { cx } from "../../_lib/utils";

export default function Progress({ value, small, tone, showLabel }: { value: number; small?: boolean; tone?: "green"; showLabel?: boolean }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="flex center gap8" style={{ width: "100%" }}>
      <div className={cx("progress grow", small && "sm", (tone === "green" || v === 100) && "green")}><span style={{ width: `${v}%` }} /></div>
      {showLabel && <span className="tiny semi" style={{ minWidth: 34, textAlign: "right" }}>{v}%</span>}
    </div>
  );
}
