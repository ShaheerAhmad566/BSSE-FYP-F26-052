// Rewrites old Roman Urdu demo texts in the database to English. Only texts that match the old demo data change; user data stays as it is.
import { DataSource } from "typeorm";
import { ENGLISH_MAP } from "./data/english-map";

const RULES: [RegExp, string][] = [
  [/^(.+) (\d{4}) mein ek chhoti si dukaan se shuru hua\. Aaj yeh (.+) ke mashhoor restaurants mein se ek hai\.$/, "$1 started as a small shop in $2. Today it is one of the best-known restaurants in $3."],
  [/^Status "(.+)" kiya$/, 'Set status to "$1"'],
  [/^Preset "(.+)" apply kiya$/, 'Applied preset "$1"'],
  [/^"(.+)" apply kiya$/, 'Applied "$1"'],
  [/^(.+) (on|off) kiya$/, "$1 $2"],
  [/^(.+) add kiya$/, "Added $1"],
  [/^(.+) delete kiya$/, "Deleted $1"],
  [/^(.+) update kiya$/, "Updated $1"],
  [/^(.+) delete kiye$/, "Deleted $1"],
  [/^(.+) update kiye$/, "Updated $1"],
  [/^(.+) change ki$/, "Changed $1"],
  [/^(.+) suspend kiya$/, "Suspended $1"],
  [/^POS order banaya \((.+)\)$/, "Created POS order ($1)"],
  [/^Shift close \(farq (.+)\)$/, "Shift close (difference $1)"],
  [/^(.+) ne urgent ticket khola hai$/, "$1 opened an urgent ticket"],
  [/^(.+) ki invoice overdue hai$/, "$1's invoice is overdue"],
  [/^(.+) ab live hai$/, "$1 is now live"],
];

function tr(s: string): string {
  if (ENGLISH_MAP[s]) return ENGLISH_MAP[s];
  for (const [re, to] of RULES) if (re.test(s)) return s.replace(re, to);
  return s;
}
function walk(v: unknown): unknown {
  if (typeof v === "string") return tr(v);
  if (Array.isArray(v)) return v.map(walk);
  if (v && typeof v === "object" && !(v instanceof Date)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
  return v;
}

export async function fixEnglish(ds: DataSource): Promise<number> {
  let total = 0;
  for (const meta of ds.entityMetadatas) {
    const repo = ds.getRepository(meta.target);
    const cols = meta.columns.filter((c) => ["text", "jsonb", "simple-array", "simple-json", String].includes(c.type as never) && !c.isPrimary);
    if (!cols.length) continue;
    const rows = await repo.find();
    for (const row of rows as Record<string, unknown>[]) {
      const patch: Record<string, unknown> = {};
      for (const c of cols) {
        const before = row[c.propertyName];
        if (before == null) continue;
        const after = walk(before);
        if (JSON.stringify(after) !== JSON.stringify(before)) patch[c.propertyName] = after;
      }
      if (Object.keys(patch).length) {
        const where = Object.fromEntries(meta.primaryColumns.map((p) => [p.propertyName, row[p.propertyName]]));
        await repo.update(where as never, patch as never);
        total++;
      }
    }
  }
  return total;
}
