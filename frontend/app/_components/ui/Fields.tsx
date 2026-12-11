"use client";
/* eslint-disable @next/next/no-img-element */ // images data-URL / external QR hain, next/image ki zaroorat nahi
import { useRef, useState, type ReactNode } from "react";
import Icon from "./Icon";
import { cx, readFileAsDataURL } from "../../_lib/utils";

export function Field({ label, required, help, children, full, error }: { label?: string; required?: boolean; help?: string; children: ReactNode; full?: boolean; error?: string }) {
  return (
    <div className={cx("field", full && "full", error && "has-error")}>
      {label && <label>{label} {required && <span className="req">*</span>}</label>}
      {children}
      {error ? <span className="field-error" role="alert"><Icon name="alert" size={13} />{error}</span> : help && <span className="help">{help}</span>}
    </div>
  );
}

/** Field ke bahar wale controls (lists, cards) ke liye akela error message */
export function FieldError({ error }: { error?: string }) {
  return error ? <span className="field-error" role="alert"><Icon name="alert" size={13} />{error}</span> : null;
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
      {!options.length && <span className="tiny muted">No options</span>}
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

export type ImageKind = "logo" | "cover" | "photo" | "item" | "generic";
const IMAGE_SPECS: Record<ImageKind, { w: number; h: number; minW: number; minH: number; ratio: string; label: string; crop: boolean }> = {
  logo: { w: 512, h: 512, minW: 128, minH: 128, ratio: "1:1 square", label: "Logo", crop: true },
  cover: { w: 1600, h: 600, minW: 800, minH: 300, ratio: "8:3 banner", label: "Cover banner", crop: true },
  photo: { w: 400, h: 400, minW: 100, minH: 100, ratio: "1:1 square", label: "Photo", crop: true },
  item: { w: 800, h: 600, minW: 300, minH: 225, ratio: "4:3", label: "Item photo", crop: true },
  generic: { w: 1600, h: 1600, minW: 50, minH: 50, ratio: "any", label: "Image", crop: false },
};
const MAX_MB = 5;
const TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

/** Recommended size text for an image field */
export function imageHint(kind: ImageKind = "generic") {
  const sp = IMAGE_SPECS[kind];
  return kind === "generic" ? `PNG, JPG or WebP • max ${MAX_MB} MB` : `Recommended ${sp.w} × ${sp.h} px (${sp.ratio}) • min ${sp.minW} × ${sp.minH} px • PNG, JPG or WebP • max ${MAX_MB} MB`;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error("bad")); im.src = src; });
}

/** Validate, centre-crop to the target ratio and resize — keeps stored images small and correctly shaped */
async function processImage(file: File, kind: ImageKind): Promise<{ data?: string; error?: string; note?: string }> {
  const sp = IMAGE_SPECS[kind];
  if (!TYPES.includes(file.type)) return { error: "Only PNG, JPG, WebP or GIF images are allowed" };
  if (file.size > MAX_MB * 1024 * 1024) return { error: `Image is too large (${(file.size / 1048576).toFixed(1)} MB) — maximum is ${MAX_MB} MB` };
  let im: HTMLImageElement;
  try { im = await loadImage(await readFileAsDataURL(file)); } catch { return { error: "This file could not be read as an image" }; }
  const W = im.naturalWidth, H = im.naturalHeight;
  if (W < sp.minW || H < sp.minH) return { error: `Image is too small (${W} × ${H} px) — minimum is ${sp.minW} × ${sp.minH} px, recommended ${sp.w} × ${sp.h} px` };
  // centre crop
  let sx = 0, sy = 0, sw = W, sh = H, note = "";
  if (sp.crop) {
    const target = sp.w / sp.h, cur = W / H;
    if (Math.abs(cur - target) / target > 0.02) {
      if (cur > target) { sw = Math.round(H * target); sx = Math.round((W - sw) / 2); } else { sh = Math.round(W / target); sy = Math.round((H - sh) / 2); }
      note = `Cropped from ${W} × ${H} to ${sp.ratio}`;
    }
  }
  const scale = Math.min(1, sp.w / sw, sp.h / sh);
  const ow = Math.max(1, Math.round(sw * scale)), oh = Math.max(1, Math.round(sh * scale));
  const c = document.createElement("canvas"); c.width = ow; c.height = oh;
  const ctx = c.getContext("2d");
  if (!ctx) return { error: "Your browser could not process this image" };
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(im, sx, sy, sw, sh, 0, 0, ow, oh);
  const keepAlpha = file.type === "image/png" || file.type === "image/webp" || file.type === "image/gif";
  let data = c.toDataURL("image/webp", 0.86);
  if (!data.startsWith("data:image/webp")) data = keepAlpha ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", 0.86);
  return { data, note: note ? `${note} • saved at ${ow} × ${oh} px` : `Saved at ${ow} × ${oh} px` };
}

export function ImageUpload({ value, onChange, label = "Upload image", kind = "generic", error }: { value: string; onChange: (v: string) => void; label?: string; kind?: ImageKind; error?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const sp = IMAGE_SPECS[kind];
  const wide = sp.w / sp.h > 1.6;
  const shown = err || error;
  return (
    <div className="flex col" style={{ gap: 6 }}>
      <div className={cx("upload", shown && "upload-error")} onClick={() => !busy && ref.current?.click()} role="button" tabIndex={0}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && ref.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={async (e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) await handle(f); }}>
        {value
          ? <img src={value} alt="" style={wide ? { width: 120, height: 45 } : sp.w !== sp.h && kind !== "generic" ? { width: 70, height: 52 } : undefined} />
          : <div className="stat-icon"><Icon name="image" /></div>}
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="semi small">{busy ? "Processing…" : value ? "Change image" : label}</div>
          <div className="tiny muted">{imageHint(kind)}</div>
          {note && !shown && value && <div className="tiny" style={{ color: "var(--green, #16a34a)", marginTop: 2 }}>✓ {note}</div>}
        </div>
        {value && <button type="button" className="act danger" title="Remove image" onClick={(e) => { e.stopPropagation(); onChange(""); setNote(""); setErr(""); }}><Icon name="trash" size={15} /></button>}
        <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) await handle(f);
          e.target.value = "";
        }} />
      </div>
      {shown && <span className="field-error" role="alert"><Icon name="alert" size={13} />{shown}</span>}
    </div>
  );
  async function handle(f: File) {
    setBusy(true); setErr(""); setNote("");
    const r = await processImage(f, kind);
    setBusy(false);
    if (r.error) { setErr(r.error); return; }
    if (r.data) { onChange(r.data); setNote(r.note ?? ""); }
  }
}

export function FileUpload({ value, onChange }: { value: string; onChange: (name: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState("");
  return (
    <div className="flex col" style={{ gap: 6 }}>
      <div className={cx("upload", err && "upload-error")} onClick={() => ref.current?.click()}>
        <div className="stat-icon"><Icon name="file" /></div>
        <div className="grow">
          <div className="semi small">{value || "Select file (PDF)"}</div>
          <div className="tiny muted">Signed agreement or document • PDF, JPG or PNG • max 10 MB</div>
        </div>
        <input ref={ref} type="file" accept="application/pdf,image/png,image/jpeg" hidden onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          if (!["application/pdf", "image/png", "image/jpeg"].includes(f.type)) return setErr("Only PDF, JPG or PNG files are allowed");
          if (f.size > 10 * 1024 * 1024) return setErr(`File is too large (${(f.size / 1048576).toFixed(1)} MB) — maximum is 10 MB`);
          setErr(""); onChange(f.name);
        }} />
      </div>
      {err && <span className="field-error" role="alert"><Icon name="alert" size={13} />{err}</span>}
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
