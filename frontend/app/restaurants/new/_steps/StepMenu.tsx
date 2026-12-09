"use client";
import { Seg } from "../../../_components/ui";
import { useStore } from "../../../_lib/store";
import { cx } from "../../../_lib/utils";
import type { StepProps } from "./types";

export default function StepMenu({ s, set }: StepProps) {
  const { db } = useStore();
  const tpl = db.templates.find((t) => t.id === s.templateId);
  return (
    <div className="flex col gap16">
      <Seg value={s.menuMode} onChange={(v) => set("menuMode", v)} items={[{ value: "template", label: "Template se shuru" }, { value: "blank", label: "Khaali menu" }]} />
      {s.menuMode === "template" ? (
        <>
          <div className="grid g3">
            {db.templates.map((t) => (
              <button type="button" key={t.id} className={cx("theme-card")} style={{ padding: 14, borderColor: s.templateId === t.id ? "var(--primary)" : "var(--line)" }} onClick={() => set("templateId", t.id)}>
                <div className="semi">{t.name}</div>
                <div className="tiny muted">{t.cuisine} • {t.categories.reduce((a, c) => a + c.items.length, 0)} items</div>
                <div className="tiny muted mt4">{t.description}</div>
              </button>
            ))}
          </div>
          {tpl && (
            <div className="inner">
              <div className="semi mb8">Preview: {tpl.name}</div>
              <div className="grid g3">
                {tpl.categories.map((c) => (
                  <div key={c.name}><div className="small semi text-primary">{c.name}</div>{c.items.map((i) => <div key={i.name} className="flex between tiny mt4"><span>{i.name}</span><span className="muted">Rs {i.price}</span></div>)}</div>
                ))}
              </div>
            </div>
          )}
        </>
      ) : <p className="muted small">Menu khaali rahega — baad mein restaurant ke Menu tab se items add karein.</p>}
    </div>
  );
}
