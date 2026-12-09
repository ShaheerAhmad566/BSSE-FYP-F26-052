"use client";
import type { ReactNode } from "react";
import { StoreProvider } from "../../_lib/store";
import { ToastProvider } from "../ui/Toast";
import { ConfirmProvider } from "../ui/Confirm";
import AppShell from "./AppShell";

function Loader() {
  return (
    <div className="loader">
      <div style={{ textAlign: "center" }}>
        <div className="spin" />
        <div className="semi">DineFlow load ho raha hai...</div>
      </div>
    </div>
  );
}

// Poora admin panel client-side chalta hai (data localStorage mein)
export default function Providers({ children }: { children: ReactNode }) {
  return (
    <StoreProvider fallback={<Loader />}>
      <ToastProvider>
        <ConfirmProvider>
          <AppShell>{children}</AppShell>
        </ConfirmProvider>
      </ToastProvider>
    </StoreProvider>
  );
}
