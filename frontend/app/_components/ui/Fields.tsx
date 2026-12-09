"use client";
/* eslint-disable @next/next/no-img-element */ // images data-URL / external QR hain, next/image ki zaroorat nahi
import { useRef, type ReactNode } from "react";
import Icon from "./Icon";
import { cx, readFileAsDataURL } from "../../_lib/utils";

export function Field({ label, required, help, children, full }: { label?: string; required?: boolean; help?: string; children: ReactNode; full?: boolean }) {
  return (
    <div className={cx("field", full && "full")}>
      {label && <label>{label} {required && <span className="req">*</span>}</label>}
      {children}
      {help && <span className="help">{help}</span>}
    </div>
  );
}

type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & { value: string | number; onChange: (v: string) => void };
export function Input({ value, onChange, className, ...rest }: InputProps) {
  return <input className={cx("input", className)} value={value ?? ""} onChange={(e) => onChange(e.target.value)} {...rest} />;
}

export function NumberInput({ value, onChange, ...rest }: Omit<InputProps, "onChange" | "value"> & { value: number; onChange: (v: number) => void }) {
  return <input className="input" type="number" value={Number.isFinite(value) ? value : 0} onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))} {...rest} />;
}

export function Textarea({ value, onChange, rows = 3, placeholder }: { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  return <textarea className="textarea" rows={rows} value={value ?? ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />;
}

export interface Opt { value: string; label: string }
export function Select({ value, onChange, options, placeholder, className }: { value: string; onChange: (v: string) => void; options: Opt[]; placeholder?: string; className?: string }) {
  return (
    <select className={cx("select", className)} value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

export function Toggle({ checked, onChange, small, label }: { checked: boolean; onChange: (v: boolean) => void; small?: boolean; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className={cx("toggle", checked && "on", small && "sm")} onClick={(e) => { e.stopPropagation(); onChange(!checked); }} />
  );
}

export function ToggleRow({ title, desc, checked, onChange, extra }: { title: ReactNode; desc?: ReactNode; checked: boolean; onChange: (v: boolean) => void; extra?: ReactNode }) {
  return (
    <div className="toggle-row">
      <div className="grow">
        <div className="semi">{title} {extra}</div>
        {desc && <div className="tiny muted">{desc}</div>}
      </div>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  );
}

export function MultiSelect({ value, onChange, options }: { value: string[]; onChange: (v: string[]) => void; options: Opt[] }) {
  const set = new Set(value);
  return (
    <div className="multi">
      {options.map((o) => (
        <button type="button" key={o.value} className={cx(set.has(o.value) && "on")}
          onClick={() => onChange(set.has(o.value) ? value.filter((v) => v !== o.value) : [...value, o.value])}>
          {o.label}
        </button>
      ))}
      {!options.length && <span className="tiny muted">Koi option nahi</span>}
    </div>
  );
}

export function ColorInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex gap8 center">
      <input type="color" className="color-input" value={value} onChange={(e) => onChange(e.target.value)} />
      <input className="input" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function ImageUpload({ value, onChange, label = "Image upload karein" }: { value: string; onChange: (v: string) => void; label?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="upload" onClick={() => ref.current?.click()}>
      {value ? <img src={value} alt="" /> : <div className="stat-icon"><Icon name="image" /></div>}
      <div className="grow">
        <div className="semi small">{value ? "Image change karein" : label}</div>
        <div className="tiny muted">PNG / JPG, 2MB tak</div>
      </div>
      {value && <button type="button" className="act danger" onClick={(e) => { e.stopPropagation(); onChange(""); }}><Icon name="trash" size={15} /></button>}
      <input ref={ref} type="file" accept="image/*" hidden onChange={async (e) => {
        const f = e.target.files?.[0];
        if (f) onChange(await readFileAsDataURL(f));
        e.target.value = "";
      }} />
    </div>
  );
}

export function FileUpload({ value, onChange }: { value: string; onChange: (name: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="upload" onClick={() => ref.current?.click()}>
      <div className="stat-icon"><Icon name="file" /></div>
      <div className="grow">
        <div className="semi small">{value || "File select karein (PDF)"}</div>
        <div className="tiny muted">Signed agreement ya document</div>
      </div>
      <input ref={ref} type="file" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onChange(f.name); e.target.value = ""; }} />
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search..." }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="search">
      <Icon name="search" size={16} />
      <input className="input" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
