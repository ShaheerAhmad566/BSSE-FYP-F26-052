"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import Modal from "./Modal";
import Button from "./Button";

interface Opts { title?: string; message: string; confirmText?: string; danger?: boolean }
const Ctx = createContext<(o: Opts) => Promise<boolean>>(async () => false);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<(Opts & { resolve: (v: boolean) => void }) | null>(null);
  const confirm = useCallback((o: Opts) => new Promise<boolean>((resolve) => setState({ ...o, resolve })), []);
  const close = (v: boolean) => { state?.resolve(v); setState(null); };
  return (
    <Ctx.Provider value={confirm}>
      {children}
      <Modal open={!!state} onClose={() => close(false)} title={state?.title ?? "Confirm"} size="sm"
        footer={<>
          <Button variant="ghost" onClick={() => close(false)}>Cancel</Button>
          <Button variant={state?.danger === false ? "primary" : "danger"} onClick={() => close(true)}>{state?.confirmText ?? "Delete"}</Button>
        </>}>
        <p style={{ color: "var(--muted)" }}>{state?.message}</p>
      </Modal>
    </Ctx.Provider>
  );
}

export const useConfirm = () => useContext(Ctx);
