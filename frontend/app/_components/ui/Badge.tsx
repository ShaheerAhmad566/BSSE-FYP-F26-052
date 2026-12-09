import { toneOf, cx } from "../../_lib/utils";

export default function Badge({ status, tone, children, dot }: { status?: string; tone?: string; children?: React.ReactNode; dot?: boolean }) {
  const t = tone ?? toneOf(status ?? "");
  return (
    <span className={cx("badge", t)}>
      {dot && <span style={{ width: 6, height: 6, borderRadius: 9, background: "currentColor" }} />}
      {children ?? (status ?? "").replace(/-/g, " ")}
    </span>
  );
}
