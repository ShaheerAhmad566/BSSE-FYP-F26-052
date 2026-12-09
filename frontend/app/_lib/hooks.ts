"use client";
import { useState } from "react";

// Form ka local draft — Save dabane pe hi store update hota hai
export function useDraft<T extends object>(initial: T) {
  const [draft, setDraft] = useState<T>(initial);
  const [base, setBase] = useState<string>(JSON.stringify(initial));
  const dirty = JSON.stringify(draft) !== base;
  const set = <K extends keyof T>(k: K, v: T[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const reset = () => setDraft(JSON.parse(base) as T);
  const commit = () => setBase(JSON.stringify(draft));
  return { draft, set, setDraft, dirty, reset, commit };
}
