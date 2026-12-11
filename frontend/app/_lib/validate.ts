// Form validation helpers — har form inline (field ke neeche) red errors dikhata hai
import { useCallback, useState } from "react";

export type Errors = Record<string, string>;

export const RX = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  // Pakistani mobile (0300-1234567, 03001234567, +923001234567) ya koi bhi 7-15 digit number
  phone: /^(\+?\d[\d\s-]{6,16}\d)$/,
  pkMobile: /^(\+92|0092|0)?3\d{2}[-\s]?\d{7}$/,
  slug: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  url: /^(https?|rtsp):\/\/[^\s]+$/i,
  pin: /^\d{4}$/,
  digits: /^\d+$/,
};

export const v = {
  required: (val: unknown, label = "This field") =>
    val === undefined || val === null || (typeof val === "string" && !val.trim()) || (Array.isArray(val) && !val.length) ? `${label} is required` : "",
  minLen: (val: string, n: number, label = "This field") => (val && val.trim().length < n ? `${label} must be at least ${n} characters` : ""),
  maxLen: (val: string, n: number, label = "This field") => (val && val.trim().length > n ? `${label} must be at most ${n} characters` : ""),
  email: (val: string) => (val && !RX.email.test(val.trim()) ? "Enter a valid email address (e.g. name@example.com)" : ""),
  phone: (val: string) => (val && !RX.phone.test(val.trim()) ? "Enter a valid phone number (e.g. 0300-1234567)" : ""),
  slug: (val: string) => (val && !RX.slug.test(val) ? "Use only lowercase letters, numbers and hyphens" : ""),
  url: (val: string) => (val && !RX.url.test(val.trim()) ? "Enter a valid URL (http://, https:// or rtsp://)" : ""),
  pin: (val: string) => (val && !RX.pin.test(val) ? "PIN must be exactly 4 digits" : ""),
  range: (val: number, min: number, max: number, label = "Value") =>
    !Number.isFinite(val) || val < min || val > max ? `${label} must be between ${min} and ${max}` : "",
  min: (val: number, min: number, label = "Value") => (!Number.isFinite(val) || val < min ? `${label} must be at least ${min}` : ""),
};

/** First non-empty message, or "" */
export const first = (...msgs: string[]) => msgs.find(Boolean) ?? "";

/** Remove empty entries */
export const clean = (e: Record<string, string>): Errors => Object.fromEntries(Object.entries(e).filter(([, m]) => m));

/**
 * Form errors state. `check(errs)` sets errors and returns true when valid.
 * `clearField(name)` removes a field's error while the user edits it.
 */
export function useErrors() {
  const [errors, setErrors] = useState<Errors>({});
  const check = useCallback((errs: Record<string, string>) => {
    const c = clean(errs);
    setErrors(c);
    if (Object.keys(c).length) {
      // pehli ghalat field tak scroll
      requestAnimationFrame(() => document.querySelector<HTMLElement>(".field.has-error input, .field.has-error select, .field.has-error textarea, .field.has-error")?.focus?.());
      return false;
    }
    return true;
  }, []);
  const clearField = useCallback((name: string) => setErrors((e) => {
    if (!e[name]) return e;
    const n = { ...e }; delete n[name]; return n;
  }), []);
  const reset = useCallback(() => setErrors({}), []);
  return { errors, check, clearField, reset, setErrors };
}

/**
 * Derived validation for controlled forms. Errors show only after the first submit attempt,
 * then update live while the user types (correct value → error disappears).
 */
export function useValidation<T>(values: T, rules: (v: T) => Record<string, string>) {
  const [tried, setTried] = useState(false);
  const all = clean(rules(values));
  const errors: Errors = tried ? all : {};
  const validate = () => {
    setTried(true);
    if (Object.keys(all).length) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>(".field.has-error input, .field.has-error select, .field.has-error textarea")?.focus());
      return false;
    }
    return true;
  };
  const reset = () => setTried(false);
  return { errors, validate, reset, valid: Object.keys(all).length === 0 };
}
