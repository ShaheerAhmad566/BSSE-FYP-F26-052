import { Injectable, NotFoundException } from "@nestjs/common";
import { DataSource } from "typeorm";
import { getCollection } from "../../common/collections";
import { sanitizeRow } from "../../common/sanitize";
import { uid } from "../../common/id";
import { RealtimeGateway } from "../realtime/realtime.gateway";

export interface ListQuery { restaurantId?: string; search?: string; limit?: string; offset?: string }

// Har resource (restaurants, items, tables, staff, orders ...) ki CRUD ek jagah
@Injectable()
export class CrudService {
  constructor(private ds: DataSource, private realtime: RealtimeGateway) {}

  private def(name: string) {
    const c = getCollection(name);
    if (!c) throw new NotFoundException(`Resource "${name}" does not exist`);
    return c;
  }

  async list(name: string, q: ListQuery) {
    const c = this.def(name);
    const meta = this.ds.getMetadata(c.entity);
    const qb = this.ds.getRepository(c.entity).createQueryBuilder("e");
    if (q.restaurantId && meta.findColumnWithPropertyName("restaurantId")) qb.andWhere("e.restaurantId = :rid", { rid: q.restaurantId });
    if (q.search) {
      const textCols = meta.columns.filter((col) => String(col.type) === "text" && !col.isArray && col.isSelect !== false).map((col) => col.propertyName);
      if (textCols.length) qb.andWhere("(" + textCols.map((k) => `e."${k}" ILIKE :s`).join(" OR ") + ")", { s: `%${q.search}%` });
    }
    if (c.orderBy === "createdAt") qb.orderBy("e.createdAt", "DESC");
    else if (c.orderBy === "sort") qb.orderBy("e.sort", "ASC");
    else qb.orderBy("e._seq", "DESC");
    const limit = Math.min(Number(q.limit) || 0, 1000);
    if (limit) qb.take(limit).skip(Number(q.offset) || 0);
    const [data, total] = await qb.getManyAndCount();
    return { data, total };
  }

  async get(name: string, id: string) {
    const c = this.def(name);
    const row = await this.ds.getRepository(c.entity).findOne({ where: { id } });
    if (!row) throw new NotFoundException(`${name}/${id} not found`);
    return row;
  }

  async create(name: string, body: Record<string, unknown>) {
    const c = this.def(name);
    const id = String(body.id || uid(name.slice(0, 3)));
    const data = { id, ...sanitizeRow(this.ds, c.entity, body, false) };
    await this.ds.getRepository(c.entity).insert(data);
    this.realtime.emitAll("db:changed", { collections: [name], clientId: null });
    return this.get(name, id);
  }

  async update(name: string, id: string, body: Record<string, unknown>) {
    const c = this.def(name);
    await this.get(name, id);
    const data = sanitizeRow(this.ds, c.entity, body, true);
    if (Object.keys(data).length) await this.ds.getRepository(c.entity).update({ id }, data);
    this.realtime.emitAll("db:changed", { collections: [name], clientId: null });
    return this.get(name, id);
  }

  async remove(name: string, id: string) {
    const c = this.def(name);
    const res = await this.ds.getRepository(c.entity).delete({ id });
    if (!res.affected) throw new NotFoundException(`${name}/${id} not found`);
    this.realtime.emitAll("db:changed", { collections: [name], clientId: null });
    return { ok: true, id };
  }
}
