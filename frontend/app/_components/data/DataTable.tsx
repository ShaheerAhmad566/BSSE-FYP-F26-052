"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState, type ReactNode } from "react";
import Icon from "../ui/Icon";
import Button from "../ui/Button";
import { SearchInput, Select, type Opt } from "../ui/Fields";
import EmptyState from "../ui/EmptyState";
import { cx, downloadCSV } from "../../_lib/utils";

export interface Column<T> {
  key: string;
  label: string;
  render?: (row: T) => ReactNode;
  value?: (row: T) => string | number;
  sortable?: boolean;
  align?: "right" | "center";
  width?: number;
}
export interface FilterDef<T> { key: string; label: string; options: Opt[]; value?: (row: T) => string }

interface Props<T extends { id: string }> {
  rows: T[];
  columns: Column<T>[];
  searchKeys?: string[];
  filters?: FilterDef<T>[];
  actions?: (row: T) => ReactNode;
  onRowClick?: (row: T) => void;
  pageSize?: number;
  toolbar?: ReactNode;
  selectable?: boolean;
  onBulkDelete?: (ids: string[]) => void;
  bulkActions?: (ids: string[], clear: () => void) => ReactNode;
  exportName?: string;
  emptyTitle?: string;
  emptyAction?: ReactNode;
  searchPlaceholder?: string;
}

export default function DataTable<T extends { id: string }>(p: Props<T>) {
  const { rows, columns, searchKeys = [], filters = [], actions, onRowClick, pageSize = 10, toolbar, selectable, onBulkDelete, bulkActions, exportName } = p;
  const [q, setQ] = useState("");
  const [fv, setFv] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(pageSize);
  const [sel, setSel] = useState<string[]>([]);

  const filtered = useMemo(() => {
    let out = rows;
    const s = q.trim().toLowerCase();
    if (s) out = out.filter((r) => searchKeys.some((k) => String((r as any)[k] ?? "").toLowerCase().includes(s)));
    filters.forEach((f) => {
      const v = fv[f.key];
      if (v) out = out.filter((r) => (f.value ? f.value(r) : String((r as any)[f.key])) === v);
    });
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      const get = (r: T) => (col?.value ? col.value(r) : (r as any)[sort.key]);
      out = [...out].sort((a, b) => {
        const x = get(a), y = get(b);
        return (typeof x === "number" && typeof y === "number" ? x - y : String(x ?? "").localeCompare(String(y ?? ""))) * sort.dir;
      });
    }
    return out;
  }, [rows, q, fv, sort, searchKeys, filters, columns]);

  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const cur = Math.min(page, pages);
  const view = filtered.slice((cur - 1) * size, cur * size);
  const allOnPage = view.length > 0 && view.every((r) => sel.includes(r.id));

  const toggleSort = (key: string) => setSort((s) => (s?.key === key ? (s.dir === 1 ? { key, dir: -1 } : null) : { key, dir: 1 }));

  return (
    <div>
      <div className="tbl-toolbar">
        {searchKeys.length > 0 && <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder={p.searchPlaceholder ?? "Search..."} />}
        {filters.map((f) => (
          <div key={f.key} style={{ minWidth: 150 }}>
            <Select value={fv[f.key] ?? ""} placeholder={`${f.label}: All`} options={f.options} onChange={(v) => { setFv((o) => ({ ...o, [f.key]: v })); setPage(1); }} />
          </div>
        ))}
        {(q || Object.values(fv).some(Boolean)) && <Button variant="ghost" size="sm" icon="x" onClick={() => { setQ(""); setFv({}); }}>Clear</Button>}
        <div className="grow" />
        {exportName && <Button variant="ghost" size="sm" icon="download" onClick={() => downloadCSV(`${exportName}.csv`, filtered as any)}>Export CSV</Button>}
        {toolbar}
      </div>

      {selectable && sel.length > 0 && (
        <div className="bulkbar">
          <span>{sel.length} selected</span>
          <div className="grow" />
          {bulkActions?.(sel, () => setSel([]))}
          {onBulkDelete && <Button size="sm" variant="danger" icon="trash" onClick={() => { onBulkDelete(sel); setSel([]); }}>Delete</Button>}
          <Button size="sm" variant="ghost" onClick={() => setSel([])}>Cancel</Button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="table-wrap"><EmptyState title={p.emptyTitle ?? "Koi record nahi mila"} text="Filter change karein ya naya add karein" action={p.emptyAction} /></div>
      ) : (
        <div className="table-wrap">
          <table className="tbl">
            <thead>
              <tr>
                {selectable && <th style={{ width: 36 }}><input type="checkbox" className="check" checked={allOnPage} onChange={() => setSel(allOnPage ? sel.filter((id) => !view.some((r) => r.id === id)) : [...new Set([...sel, ...view.map((r) => r.id)])])} /></th>}
                {columns.map((c) => (
                  <th key={c.key} className={cx(c.sortable !== false && "sortable")} style={{ textAlign: c.align, width: c.width }} onClick={() => c.sortable !== false && toggleSort(c.key)}>
                    {c.label}{sort?.key === c.key && <Icon name={sort.dir === 1 ? "arrowUp" : "arrowDown"} size={11} style={{ marginLeft: 4, verticalAlign: -1 }} />}
                  </th>
                ))}
                {actions && <th style={{ textAlign: "right" }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {view.map((r) => (
                <tr key={r.id} className={cx(onRowClick && "clickable")} onClick={() => onRowClick?.(r)}>
                  {selectable && <td onClick={(e) => e.stopPropagation()}><input type="checkbox" className="check" checked={sel.includes(r.id)} onChange={() => setSel(sel.includes(r.id) ? sel.filter((x) => x !== r.id) : [...sel, r.id])} /></td>}
                  {columns.map((c) => <td key={c.key} style={{ textAlign: c.align }}>{c.render ? c.render(r) : String((r as any)[c.key] ?? "—")}</td>)}
                  {actions && <td style={{ textAlign: "right" }} onClick={(e) => e.stopPropagation()}><div className="flex gap4 end">{actions(r)}</div></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="pager">
          <div className="flex center gap8 small muted">
            <span>{(cur - 1) * size + 1}-{Math.min(cur * size, filtered.length)} of {filtered.length}</span>
            <select className="select sm" style={{ width: 80 }} value={size} onChange={(e) => { setSize(Number(e.target.value)); setPage(1); }}>
              {[5, 10, 20, 50].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div className="pages">
            <button disabled={cur === 1} onClick={() => setPage(cur - 1)}><Icon name="chevronLeft" size={14} /></button>
            {Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - cur) <= 1).map((n, i, arr) => (
              <span key={n} className="flex gap4">
                {i > 0 && n - arr[i - 1] > 1 && <button disabled>…</button>}
                <button className={cx(n === cur && "on")} onClick={() => setPage(n)}>{n}</button>
              </span>
            ))}
            <button disabled={cur === pages} onClick={() => setPage(cur + 1)}><Icon name="chevronRight" size={14} /></button>
          </div>
        </div>
      )}
    </div>
  );
}
