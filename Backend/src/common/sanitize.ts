import type { DataSource, EntityTarget, ObjectLiteral } from "typeorm";

// Client se aaya data entity ke columns ke mutabiq saaf karta hai:
// - unknown fields hata deta hai
// - number/boolean/date types theek karta hai
// - hidden columns (_seq, passwordHash) kabhi set nahi hone deta
export function sanitizeRow(ds: DataSource, entity: EntityTarget<ObjectLiteral>, input: Record<string, unknown>, partial: boolean): Record<string, unknown> {
  const meta = ds.getMetadata(entity);
  const out: Record<string, unknown> = {};
  for (const col of meta.columns) {
    const key = col.propertyName;
    if (col.isGenerated || col.isSelect === false) continue;
    if (!(key in input)) continue;
    const v = input[key];
    const type = String(col.type);
    if (col.isArray) {
      out[key] = Array.isArray(v) ? v.map((x) => String(x)) : [];
    } else if (type === "int") {
      out[key] = Math.round(Number(v) || 0);
    } else if (type === "double precision") {
      out[key] = Number(v) || 0;
    } else if (type === "boolean") {
      out[key] = v === true || v === "true" || v === 1;
    } else if (type === "jsonb") {
      out[key] = v ?? (partial ? undefined : {});
    } else if (type === "timestamptz") {
      const d = v ? new Date(String(v)) : new Date();
      out[key] = isNaN(d.getTime()) ? new Date() : d;
    } else {
      out[key] = v === null || v === undefined ? "" : String(v);
    }
  }
  return out;
}
