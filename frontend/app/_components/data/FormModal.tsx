"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import Modal from "../ui/Modal";
import Button from "../ui/Button";
import { useToast } from "../ui/Toast";
import { Field, Input, NumberInput, Select, Textarea, Toggle, MultiSelect, ColorInput, ImageUpload, FileUpload, type Opt } from "../ui/Fields";
import { useStore } from "../../_lib/store";
import type { DB } from "../../_lib/types";

export type FieldType = "text" | "number" | "email" | "tel" | "password" | "textarea" | "select" | "toggle" | "date" | "time" | "color" | "multiselect" | "image" | "file";

export interface FieldDef {
  name: string;
  label: string;
  type?: FieldType;
  options?: Opt[] | ((db: DB, values: Record<string, any>) => Opt[]);
  required?: boolean;
  placeholder?: string;
  full?: boolean;
  help?: string;
  hidden?: (values: Record<string, any>) => boolean;
}

export function FieldsRenderer({ fields, values, set }: { fields: FieldDef[]; values: Record<string, any>; set: (name: string, v: any) => void }) {
  const { db } = useStore();
  return (
    <div className="form-grid">
      {fields.filter((f) => !f.hidden?.(values)).map((f) => {
        const t = f.type ?? "text";
        const opts = typeof f.options === "function" ? f.options(db, values) : f.options ?? [];
        const v = values[f.name];
        const full = f.full || ["textarea", "multiselect", "image", "file"].includes(t);
        let el;
        if (t === "textarea") el = <Textarea value={v ?? ""} onChange={(x) => set(f.name, x)} placeholder={f.placeholder} />;
        else if (t === "number") el = <NumberInput value={Number(v ?? 0)} onChange={(x) => set(f.name, x)} />;
        else if (t === "select") el = <Select value={String(v ?? "")} onChange={(x) => set(f.name, x)} options={opts} placeholder={f.required ? "Select karein" : "—"} />;
        else if (t === "toggle") el = <div className="toggle-row"><span className="small muted">{v ? "On" : "Off"}</span><Toggle checked={!!v} onChange={(x) => set(f.name, x)} /></div>;
        else if (t === "multiselect") el = <MultiSelect value={Array.isArray(v) ? v : []} onChange={(x) => set(f.name, x)} options={opts} />;
        else if (t === "color") el = <ColorInput value={v || "#E8603C"} onChange={(x) => set(f.name, x)} />;
        else if (t === "image") el = <ImageUpload value={v ?? ""} onChange={(x) => set(f.name, x)} />;
        else if (t === "file") el = <FileUpload value={v ?? ""} onChange={(x) => set(f.name, x)} />;
        else el = <Input type={t} value={v ?? ""} onChange={(x) => set(f.name, x)} placeholder={f.placeholder} />;
        return <Field key={f.name} label={f.label} required={f.required} help={f.help} full={full}>{el}</Field>;
      })}
    </div>
  );
}

export default function FormModal({ open, onClose, title, fields, initial, onSubmit, submitText = "Save", size = "md" }: {
  open: boolean; onClose: () => void; title: string; fields: FieldDef[]; initial: Record<string, any>;
  onSubmit: (values: Record<string, any>) => void; submitText?: string; size?: "sm" | "md" | "lg";
}) {
  // key se modal har baar fresh values ke saath khulta hai
  return open ? <Inner key={JSON.stringify(initial).slice(0, 200) + title} {...{ onClose, title, fields, initial, onSubmit, submitText, size }} /> : null;
}

function Inner({ onClose, title, fields, initial, onSubmit, submitText, size }: { onClose: () => void; title: string; fields: FieldDef[]; initial: Record<string, any>; onSubmit: (v: Record<string, any>) => void; submitText: string; size: "sm" | "md" | "lg" }) {
  const [values, setValues] = useState<Record<string, any>>(initial);
  const toast = useToast();
  const set = (n: string, v: any) => setValues((o) => ({ ...o, [n]: v }));
  const submit = () => {
    const missing = fields.find((f) => f.required && !f.hidden?.(values) && (values[f.name] === "" || values[f.name] === undefined || values[f.name] === null));
    if (missing) { toast(`"${missing.label}" zaroori hai`, "error"); return; }
    onSubmit(values);
  };
  return (
    <Modal open onClose={onClose} title={title} size={size}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button icon="check" onClick={submit}>{submitText}</Button></>}>
      <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <FieldsRenderer fields={fields} values={values} set={set} />
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
