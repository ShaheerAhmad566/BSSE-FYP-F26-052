import { BadRequestException, Injectable } from "@nestjs/common";
import { DataSource, In, type EntityManager } from "typeorm";
import { COLLECTIONS, SECTION_KEYS, getCollection } from "../../common/collections";
import { sanitizeRow } from "../../common/sanitize";
import { Setting } from "../../entities";
import { RealtimeGateway } from "../realtime/realtime.gateway";

export interface SyncPayload {
  clientId?: string;
  upserts?: Record<string, Record<string, unknown>[]>;
  deletes?: Record<string, string[]>;
  sections?: Record<string, Record<string, unknown>>;
}

const CHUNK = 200;

@Injectable()
export class SyncService {
  constructor(private ds: DataSource, private realtime: RealtimeGateway) {}

  // Admin panel ka saara data ek request mein
  async bootstrap(): Promise<Record<string, unknown>> {
    const out: Record<string, unknown> = {};
    for (const c of COLLECTIONS) {
      const qb = this.ds.getRepository(c.entity).createQueryBuilder("e");
      if (c.orderBy === "createdAt") qb.orderBy("e.createdAt", "DESC");
      else if (c.orderBy === "sort") qb.orderBy("e.sort", "ASC");
      else qb.orderBy("e._seq", "DESC");
      out[c.name] = await qb.getMany();
    }
    const settings = await this.ds.getRepository(Setting).find();
    for (const key of SECTION_KEYS) out[key] = settings.find((s) => s.key === key)?.value ?? {};
    return out;
  }

  // Frontend ki changes (create / update / delete) ek transaction mein
  async apply(payload: SyncPayload): Promise<{ ok: true; changed: string[] }> {
    const changed = new Set<string>();
    for (const name of [...Object.keys(payload.upserts ?? {}), ...Object.keys(payload.deletes ?? {})]) {
      if (!getCollection(name)) throw new BadRequestException(`Unknown collection: ${name}`);
    }
    for (const key of Object.keys(payload.sections ?? {})) {
      if (!SECTION_KEYS.includes(key as never)) throw new BadRequestException(`Unknown section: ${key}`);
    }

    await this.ds.transaction(async (em) => {
      // 1) deletes — children pehle
      for (const c of [...COLLECTIONS].reverse()) {
        const ids = payload.deletes?.[c.name];
        if (!ids?.length) continue;
        for (let i = 0; i < ids.length; i += CHUNK) await em.getRepository(c.entity).delete({ id: In(ids.slice(i, i + CHUNK)) });
        changed.add(c.name);
      }
      // 2) upserts — parents pehle
      for (const c of COLLECTIONS) {
        const rows = payload.upserts?.[c.name];
        if (!rows?.length) continue;
        await this.upsertRows(em, c.name, rows);
        changed.add(c.name);
      }
      // 3) settings / ai / profile
      for (const [key, value] of Object.entries(payload.sections ?? {})) {
        await em.getRepository(Setting).save({ key, value });
        changed.add(key);
      }
    });

    const list = [...changed];
    if (list.length) this.realtime.emitAll("db:changed", { collections: list, clientId: payload.clientId ?? null });
    return { ok: true, changed: list };
  }

  async upsertRows(em: EntityManager, name: string, rows: Record<string, unknown>[]) {
    const c = getCollection(name)!;
    const repo = em.getRepository(c.entity);
    const ids = rows.map((r) => String(r.id ?? "")).filter(Boolean);
    if (ids.length !== rows.length) throw new BadRequestException(`${name}: har row ka id zaroori hai`);
    const existing = new Set<string>();
    for (let i = 0; i < ids.length; i += CHUNK) {
      const found = await repo.find({ where: { id: In(ids.slice(i, i + CHUNK)) }, select: { id: true } as never });
      found.forEach((f) => existing.add(String((f as { id: string }).id)));
    }
    // naye rows ulte order mein insert — taake list mein frontend wala order rahe
    const fresh = rows.filter((r) => !existing.has(String(r.id))).reverse().map((r) => ({ id: String(r.id), ...sanitizeRow(this.ds, c.entity, r, false) }));
    for (let i = 0; i < fresh.length; i += CHUNK) await repo.insert(fresh.slice(i, i + CHUNK));
    for (const r of rows.filter((x) => existing.has(String(x.id)))) {
      const data = sanitizeRow(this.ds, c.entity, r, true);
      if (Object.keys(data).length) await repo.update({ id: String(r.id) }, data);
    }
  }

  // Poora database replace (reset / backup restore)
  async replaceAll(data: Record<string, unknown>, extra?: (em: EntityManager) => Promise<void>) {
    await this.ds.transaction(async (em) => {
      const tables = this.ds.entityMetadatas.map((m) => `"${m.tableName}"`).join(", ");
      await em.query(`TRUNCATE TABLE ${tables} RESTART IDENTITY CASCADE`);
      for (const c of COLLECTIONS) {
        const rows = (data[c.name] as Record<string, unknown>[] | undefined) ?? [];
        if (rows.length) await this.upsertRows(em, c.name, rows);
      }
      for (const key of SECTION_KEYS) {
        if (data[key]) await em.getRepository(Setting).save({ key, value: data[key] as Record<string, unknown> });
      }
      if (extra) await extra(em);
    });
    this.realtime.emitAll("db:changed", { collections: ["*"], clientId: null });
  }
}
