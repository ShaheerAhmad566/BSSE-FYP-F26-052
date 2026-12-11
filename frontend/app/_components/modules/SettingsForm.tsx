"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, type ReactNode } from "react";
import { useStore } from "../../_lib/store";
import { useDraft } from "../../_lib/hooks";
import { SaveBar, useToast } from "../ui";
import { FieldsRenderer, validateFields, type FieldDef } from "../data/FormModal";
import type { Errors } from "../../_lib/validate";

// Platform settings ka reusable form (har settings page isi ko use karta hai)
export default function SettingsForm({ title, subtitle, fields, children }: { title: string; subtitle?: string; fields: FieldDef[]; children?: (values: Record<string, any>) => ReactNode }) {
  const { db, setSection } = useStore();
  const toast = useToast();
  const initial = Object.fromEntries(fields.map((f) => [f.name, (db.settings as any)[f.name]]));
  const { draft, setDraft, dirty, reset, commit } = useDraft<Record<string, any>>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [tried, setTried] = useState(false);
  const save = () => {
    const e = validateFields(fields, draft);
    setErrors(e); setTried(true);
    if (Object.keys(e).length) return toast("Please fix the highlighted fields", "error");
    setSection("settings", draft, { action: `${title} settings update`, target: "Platform", module: "Settings" }); commit(); toast("Settings saved");
  };
  const set = (n: string, v: any) => {
    const next = { ...draft, [n]: v };
    setDraft(next);
    if (tried) setErrors(validateFields(fields, next));
  };
  return (
    <>
      <div className="card">
        <div className="card-head"><div><div className="card-title">{title}</div>{subtitle && <div className="card-sub">{subtitle}</div>}</div></div>
        <FieldsRenderer fields={fields} values={draft} set={set} errors={errors} />
      </div>
      {children?.(draft)}
      <SaveBar dirty={dirty} onSave={save} onReset={() => { reset(); setErrors({}); setTried(false); }} />
    </>
  );
}
