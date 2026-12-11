"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import Modal from "../ui/Modal";
import Button from "../ui/Button";
import { useToast } from "../ui/Toast";
import { Field, Input, NumberInput, Select, Textarea, Toggle, MultiSelect, ColorInput, ImageUpload, FileUpload, type ImageKind, type Opt } from "../ui/Fields";
import { useStore } from "../../_lib/store";
import { first, v as rule, type Errors } from "../../_lib/validate";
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
  min?: number;
  /** image fields: size preset (logo / cover / photo / item) */
  imageKind?: ImageKind;
  max?: number;
  minLength?: number;
  maxLength?: number;
  /** custom rule — error message ya "" */
  validate?: (value: any, values: Record<string, any>) => string | undefined;
}

/** Field ki value check karo: required, type (email/tel/url), length, number range, custom */
export function validateField(f: FieldDef, values: Record<string, any>): string {
  if (f.hidden?.(values)) return "";
  const t = f.type ?? "text";
  const val = values[f.name];
  const empty = val === "" || val === undefined || val === null || (Array.isArray(val) && !val.length);
  if (f.required && t !== "toggle" && (empty || (typeof val === "string" && !val.trim()))) return `${f.label} is required`;
  if (empty) return f.validate?.(val, values) ?? "";
  if (f.required && t === "text" && typeof val === "string" && val.trim().length < 2) return `${f.label} must be at least 2 characters`;
  const str = typeof val === "string" ? val : "";
  return first(
    t === "email" ? rule.email(str) : "",
    t === "tel" ? rule.phone(str) : "",
    t === "number" && f.min !== undefined ? rule.min(Number(val), f.min, f.label) : "",
    t === "number" && f.max !== undefined && Number(val) > f.max ? `${f.label} must be at most ${f.max}` : "",
    t === "number" && f.min === undefined && Number(val) < 0 ? `${f.label} cannot be negative` : "",
    f.minLength ? rule.minLen(str, f.minLength, f.label) : "",
    f.maxLength ? rule.maxLen(str, f.maxLength, f.label) : "",
    /pin/i.test(f.name) && t !== "number" ? rule.pin(str) : "",
    f.validate?.(val, values) ?? "",
  );
}

export function validateFields(fields: FieldDef[], values: Record<string, any>): Errors {
  const e: Errors = {};
  for (const f of fields) { const m = validateField(f, values); if (m) e[f.name] = m; }
  return e;
}

export function FieldsRenderer({ fields, values, set, errors = {} }: { fields: FieldDef[]; values: Record<string, any>; set: (name: string, v: any) => void; errors?: Errors }) {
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
        else if (t === "select") el = <Select value={String(v ?? "")} onChange={(x) => set(f.name, x)} options={opts} placeholder={f.required ? "Select" : "—"} />;
        else if (t === "toggle") el = <div className="toggle-row"><span className="small muted">{v ? "On" : "Off"}</span><Toggle checked={!!v} onChange={(x) => set(f.name, x)} /></div>;
        else if (t === "multiselect") el = <MultiSelect value={Array.isArray(v) ? v : []} onChange={(x) => set(f.name, x)} options={opts} />;
        else if (t === "color") el = <ColorInput value={v || "#E8603C"} onChange={(x) => set(f.name, x)} />;
        else if (t === "image") el = <ImageUpload kind={f.imageKind} value={v ?? ""} onChange={(x) => set(f.name, x)} />;
        else if (t === "file") el = <FileUpload value={v ?? ""} onChange={(x) => set(f.name, x)} />;
        else el = <Input type={t} value={v ?? ""} onChange={(x) => set(f.name, x)} placeholder={f.placeholder} />;
        return <Field key={f.name} label={f.label} required={f.required} help={f.help} full={full} error={errors[f.name]}>{el}</Field>;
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
  const [errors, setErrors] = useState<Errors>({});
  const [tried, setTried] = useState(false);
  const toast = useToast();
  const set = (n: string, v: any) => {
    const next = { ...values, [n]: v };
    setValues(next);
    // submit ke baad live validation — sahi value likhte hi error hat jata hai
    if (tried) setErrors(validateFields(fields, next));
  };
  const submit = () => {
    const e = validateFields(fields, values);
    setErrors(e); setTried(true);
    if (Object.keys(e).length) { toast("Please fix the highlighted fields", "error"); return; }
    onSubmit(values);
  };
  return (
    <Modal open onClose={onClose} title={title} size={size}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button icon="check" onClick={submit}>{submitText}</Button></>}>
      <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <FieldsRenderer fields={fields} values={values} set={set} errors={errors} />
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
