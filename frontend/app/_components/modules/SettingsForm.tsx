"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { ReactNode } from "react";
import { useStore } from "../../_lib/store";
import { useDraft } from "../../_lib/hooks";
import { SaveBar, useToast } from "../ui";
import { FieldsRenderer, type FieldDef } from "../data/FormModal";

// Platform settings ka reusable form (har settings page isi ko use karta hai)
export default function SettingsForm({ title, subtitle, fields, children }: { title: string; subtitle?: string; fields: FieldDef[]; children?: (values: Record<string, any>) => ReactNode }) {
  const { db, setSection } = useStore();
  const toast = useToast();
  const initial = Object.fromEntries(fields.map((f) => [f.name, (db.settings as any)[f.name]]));
  const { draft, setDraft, dirty, reset, commit } = useDraft<Record<string, any>>(initial);
  const save = () => { setSection("settings", draft, { action: `${title} settings update`, target: "Platform", module: "Settings" }); commit(); toast("Settings save ho gayi"); };
  return (
    <>
      <div className="card">
        <div className="card-head"><div><div className="card-title">{title}</div>{subtitle && <div className="card-sub">{subtitle}</div>}</div></div>
        <FieldsRenderer fields={fields} values={draft} set={(n, v) => setDraft((d) => ({ ...d, [n]: v }))} />
      </div>
      {children?.(draft)}
      <SaveBar dirty={dirty} onSave={save} onReset={reset} />
    </>
  );
}
