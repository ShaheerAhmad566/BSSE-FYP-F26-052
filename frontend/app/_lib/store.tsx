"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CollectionKey, DB, Row, SectionKey } from "./types";
import { createSeed } from "./seed";
import { uid } from "./utils";
import { api } from "./api";

// ===== Data store =====
// Saara data backend (NestJS + PostgreSQL) se aata hai.
// Har change pehle screen pe foran dikhta hai, phir backend ko /api/sync se bhej diya jata hai.

const OFFLINE_KEY = "dineflow-offline-demo";
const COLLECTION_KEYS: CollectionKey[] = [
  "restaurants", "categories", "items", "tables", "staff", "discounts", "orders", "reservations", "stock", "riders", "deliveries",
  "plans", "invoices", "gateways", "transactions", "themes", "templates", "games", "agreements", "tickets", "announcements", "notifications", "team", "logs",
];
const SECTION_KEYS: SectionKey[] = ["settings", "ai", "profile"];

export type SyncState = "saved" | "saving" | "error" | "offline";
interface LogInfo { action: string; target: string; module: string }

interface StoreApi {
  db: DB;
  syncState: SyncState;
  syncError: string;
  add: <K extends CollectionKey>(key: K, item: Omit<Row<K>, "id"> & { id?: string }, log?: LogInfo) => Row<K>;
  addMany: <K extends CollectionKey>(key: K, items: (Omit<Row<K>, "id"> & { id?: string })[], log?: LogInfo) => void;
  update: <K extends CollectionKey>(key: K, id: string, patch: Partial<Row<K>>, log?: LogInfo) => void;
  remove: <K extends CollectionKey>(key: K, id: string | string[], log?: LogInfo) => void;
  setSection: <S extends SectionKey>(key: S, patch: Partial<DB[S]>, log?: LogInfo) => void;
  mutate: (fn: (db: DB) => DB, log?: LogInfo) => void;
  log: (info: LogInfo) => void;
  resetData: () => Promise<void>;
  importData: (data: DB) => Promise<void>;
  reload: () => Promise<void>;
}

const StoreContext = createContext<StoreApi | null>(null);

function withLog(db: DB, log?: LogInfo): DB {
  if (!log) return db;
  const entry = { id: uid("lg"), user: db.profile.name, action: log.action, target: log.target, module: log.module, createdAt: new Date().toISOString() };
  return { ...db, logs: [entry, ...db.logs].slice(0, 500) };
}

// Purane aur naye data ka farq — sirf badli hui rows backend ko jati hain
function diff(prev: DB, next: DB) {
  const upserts: Record<string, unknown[]> = {};
  const deletes: Record<string, string[]> = {};
  const sections: Record<string, unknown> = {};
  for (const k of COLLECTION_KEYS) {
    const a = prev[k] as { id: string }[];
    const b = next[k] as { id: string }[];
    if (a === b) continue;
    const old = new Map(a.map((r) => [r.id, r]));
    const ids = new Set<string>();
    const changed = b.filter((r) => {
      ids.add(r.id);
      const o = old.get(r.id);
      return !o || (o !== r && JSON.stringify(o) !== JSON.stringify(r));
    });
    const gone = a.filter((r) => !ids.has(r.id)).map((r) => r.id);
    if (changed.length) upserts[k] = changed;
    if (gone.length) deletes[k] = gone;
  }
  for (const s of SECTION_KEYS) {
    if (prev[s] !== next[s] && JSON.stringify(prev[s]) !== JSON.stringify(next[s])) sections[s] = next[s];
  }
  const empty = !Object.keys(upserts).length && !Object.keys(deletes).length && !Object.keys(sections).length;
  return empty ? null : { upserts, deletes, sections };
}

export function StoreProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const [db, setDb] = useState<DB | null>(null);
  const [loadError, setLoadError] = useState("");
  const [offline, setOffline] = useState(false);
  const [syncState, setSyncState] = useState<SyncState>("saved");
  const [syncError, setSyncError] = useState("");
  const ref = useRef<DB | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef(0);
  const offlineRef = useRef(false);

  const apply = useCallback((next: DB) => { ref.current = next; setDb(next); }, []);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const data = await api<DB>("/bootstrap");
      apply({ ...createSeed(), ...data });
      setSyncState("saved");
    } catch (e) {
      setLoadError((e as Error).message);
    }
  }, [apply]);

  useEffect(() => {
    // pichli dafa offline demo chuna tha to wahi
    if (typeof window !== "undefined" && localStorage.getItem(OFFLINE_KEY) === "1") {
      offlineRef.current = true;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOffline(true);
      setSyncState("offline");
      let data: DB | null = null;
      try { data = JSON.parse(localStorage.getItem("dineflow-admin-v1") || "null") as DB | null; } catch { data = null; }
      apply(data ? { ...createSeed(), ...data } : createSeed());
      return;
    }
    void load();
  }, [load, apply]);

  // Doosri tab / device ne change kiya ho to window focus pe taaza data
  useEffect(() => {
    const onFocus = () => { if (!offlineRef.current && pending.current === 0 && ref.current) void load(); };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [load]);

  const send = useCallback((payload: NonNullable<ReturnType<typeof diff>>) => {
    pending.current++;
    setSyncState("saving");
    queue.current = queue.current.then(async () => {
      try {
        await api("/sync", { method: "POST", body: payload });
        setSyncError("");
        if (pending.current === 1) setSyncState("saved");
      } catch (e) {
        setSyncError((e as Error).message);
        setSyncState("error");
      } finally {
        pending.current--;
      }
    });
  }, []);

  const mutate = useCallback((fn: (d: DB) => DB, log?: LogInfo) => {
    const prev = ref.current;
    if (!prev) return;
    const next = withLog(fn(prev), log);
    apply(next);
    if (offlineRef.current) {
      try { localStorage.setItem("dineflow-admin-v1", JSON.stringify(next)); } catch { /* storage full */ }
      return;
    }
    const d = diff(prev, next);
    if (d) send(d);
  }, [apply, send]);

  const api_ = useMemo<StoreApi | null>(() => {
    if (!db) return null;
    return {
      db,
      syncState,
      syncError,
      mutate,
      add: (key, item, log) => {
        const row = { ...item, id: item.id || uid(String(key).slice(0, 3)) } as Row<typeof key>;
        mutate((d) => ({ ...d, [key]: [row, ...(d[key] as unknown[])] }), log);
        return row;
      },
      addMany: (key, items, log) => {
        const rows = items.map((it) => ({ ...it, id: it.id || uid(String(key).slice(0, 3)) }));
        mutate((d) => ({ ...d, [key]: [...rows, ...(d[key] as unknown[])] }), log);
      },
      update: (key, id, patch, log) => {
        mutate((d) => ({ ...d, [key]: (d[key] as { id: string }[]).map((r) => (r.id === id ? { ...r, ...patch } : r)) }), log);
      },
      remove: (key, id, log) => {
        const ids = Array.isArray(id) ? id : [id];
        mutate((d) => ({ ...d, [key]: (d[key] as { id: string }[]).filter((r) => !ids.includes(r.id)) }), log);
      },
      setSection: (key, patch, log) => {
        mutate((d) => ({ ...d, [key]: { ...d[key], ...patch } }), log);
      },
      log: (info) => mutate((d) => d, info),
      reload: load,
      resetData: async () => {
        if (offline) { apply(createSeed()); localStorage.removeItem("dineflow-admin-v1"); return; }
        const data = await api<DB>("/reset", { method: "POST" });
        apply({ ...createSeed(), ...data });
      },
      importData: async (data) => {
        if (offline) { apply({ ...createSeed(), ...data }); return; }
        const fresh = await api<DB>("/import", { method: "POST", body: data });
        apply({ ...createSeed(), ...fresh });
      },
    };
  }, [db, syncState, syncError, mutate, load, apply, offline]);

  // refs sirf event handlers (add/update/remove) mein parhe jate hain, render mein nahi
  // eslint-disable-next-line react-hooks/refs
  if (!api_) {
    if (loadError) {
      return (
        <div className="loader">
          <div className="card" style={{ maxWidth: 480, textAlign: "center", padding: 32 }}>
            <div className="h2">Backend se connect nahi ho saka</div>
            <p className="muted small mt8">Backend folder mein <code>npm run start:dev</code> chalayein, phir Retry dabayein.<br />Error: {loadError}</p>
            <div className="flex gap8 mt16" style={{ justifyContent: "center" }}>
              <button className="btn btn-primary" onClick={() => void load()}>Retry</button>
              <button className="btn btn-ghost" onClick={() => { localStorage.setItem(OFFLINE_KEY, "1"); location.reload(); }}>Offline demo chalayein</button>
            </div>
          </div>
        </div>
      );
    }
    return <>{fallback}</>;
  }
  return (
    <StoreContext.Provider value={api_}>
      {offline && (
        <div className="no-print" style={{ background: "#1f1a18", color: "#fff", fontSize: 12.5, padding: "6px 16px", textAlign: "center" }}>
          Offline demo mode — data sirf is browser mein save ho raha hai.{" "}
          <button style={{ textDecoration: "underline", color: "#fff" }} onClick={() => { localStorage.removeItem(OFFLINE_KEY); location.reload(); }}>Backend se connect karein</button>
        </div>
      )}
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreApi {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

export function useRestaurant(id: string) {
  const { db } = useStore();
  return db.restaurants.find((r) => r.id === id);
}
