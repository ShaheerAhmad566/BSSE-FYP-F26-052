"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, type ReactNode } from "react";
import DataTable, { type Column, type FilterDef } from "./DataTable";
import FormModal, { type FieldDef } from "./FormModal";
import Button, { IconAction } from "../ui/Button";
import PageHeader from "../ui/PageHeader";
import { useToast } from "../ui/Toast";
import { useConfirm } from "../ui/Confirm";
import { useStore } from "../../_lib/store";
import type { CollectionKey } from "../../_lib/types";

export interface CrudProps {
  collection: CollectionKey;
  itemName: string;              // e.g. "Staff member"
  module: string;                // activity log module
  titleKey: string;              // row field used in logs / confirm text
  columns: Column<any>[];
  fields: FieldDef[];
  defaults: Record<string, any> | (() => Record<string, any>);
  scope?: Record<string, any>;   // e.g. { restaurantId }
  title?: string;
  subtitle?: string;
  crumbs?: { label: string; href?: string }[];
  filters?: FilterDef<any>[];
  searchKeys?: string[];
  stats?: (rows: any[]) => ReactNode;
  extraActions?: (row: any) => ReactNode;
  headerActions?: ReactNode;
  onRowClick?: (row: any) => void;
  beforeSave?: (values: Record<string, any>, isEdit: boolean) => Record<string, any>;
  canAdd?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  card?: boolean;
  modalSize?: "sm" | "md" | "lg";
  sortRows?: (a: any, b: any) => number;
  startCreating?: boolean;
}

export default function CrudPage(p: CrudProps) {
  const { db, add, update, remove } = useStore();
  const toast = useToast();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<any | null>(null);
  const [creating, setCreating] = useState(!!p.startCreating);

  let rows = (db[p.collection] as any[]).filter((r) => !p.scope || Object.entries(p.scope).every(([k, v]) => r[k] === v));
  if (p.sortRows) rows = [...rows].sort(p.sortRows);
  const defaults = typeof p.defaults === "function" ? p.defaults() : p.defaults;

  const save = (values: Record<string, any>) => {
    const isEdit = !!editing;
    const v = p.beforeSave ? p.beforeSave(values, isEdit) : values;
    const name = String(v[p.titleKey] ?? p.itemName);
    if (isEdit) {
      update(p.collection, editing.id, v as any, { action: `${p.itemName} update kiya`, target: name, module: p.module });
      toast(`${p.itemName} update ho gaya`);
    } else {
      add(p.collection, { ...defaults, ...v, ...(p.scope ?? {}) } as any, { action: `${p.itemName} add kiya`, target: name, module: p.module });
      toast(`${p.itemName} add ho gaya`);
    }
    setEditing(null);
    setCreating(false);
  };

  const del = async (row: any) => {
    if (await confirm({ title: `${p.itemName} delete karein?`, message: `"${row[p.titleKey]}" hamesha ke liye delete ho jayega.` })) {
      remove(p.collection, row.id, { action: `${p.itemName} delete kiya`, target: String(row[p.titleKey]), module: p.module });
      toast(`${p.itemName} delete ho gaya`, "info");
    }
  };

  const bulkDelete = async (ids: string[]) => {
    if (await confirm({ title: "Selected delete karein?", message: `${ids.length} records delete ho jayenge.` })) {
      remove(p.collection, ids, { action: `${ids.length} ${p.itemName} delete kiye`, target: "Bulk", module: p.module });
      toast(`${ids.length} records delete ho gaye`, "info");
    }
  };

  const addBtn = p.canAdd !== false && <Button icon="plus" onClick={() => setCreating(true)}>Add {p.itemName}</Button>;
  const table = (
    <DataTable
      rows={rows}
      columns={p.columns}
      filters={p.filters}
      searchKeys={p.searchKeys}
      exportName={p.collection}
      selectable={p.canDelete !== false}
      onBulkDelete={p.canDelete !== false ? bulkDelete : undefined}
      onRowClick={p.onRowClick ?? (p.canEdit !== false ? (r) => setEditing(r) : undefined)}
      emptyAction={addBtn || undefined}
      actions={(r) => (
        <>
          {p.extraActions?.(r)}
          {p.canEdit !== false && <IconAction icon="edit" title="Edit" onClick={() => setEditing(r)} />}
          {p.canDelete !== false && <IconAction icon="trash" title="Delete" danger onClick={() => del(r)} />}
        </>
      )}
    />
  );

  return (
    <>
      {p.title && <PageHeader title={p.title} subtitle={p.subtitle} crumbs={p.crumbs} actions={<>{p.headerActions}{addBtn}</>} />}
      {p.stats?.(rows)}
      {p.card === false ? table : (
        <div className="card">
          {!p.title && (
            <div className="card-head">
              <div className="card-title">{p.itemName} list <span className="muted small">({rows.length})</span></div>
              <div className="flex gap8">{p.headerActions}{addBtn}</div>
            </div>
          )}
          {table}
        </div>
      )}
      <FormModal
        open={creating || !!editing}
        onClose={() => { setCreating(false); setEditing(null); }}
        title={editing ? `Edit ${p.itemName}` : `Add ${p.itemName}`}
        fields={p.fields}
        initial={editing ?? defaults}
        onSubmit={save}
        size={p.modalSize}
      />
    </>
  );
}
