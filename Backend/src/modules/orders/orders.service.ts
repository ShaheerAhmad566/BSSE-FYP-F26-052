import { Injectable, NotFoundException } from "@nestjs/common";
import { DataSource, In } from "typeorm";
import { Order, Restaurant } from "../../entities";
import { RealtimeGateway } from "../realtime/realtime.gateway";
import { uid } from "../../common/id";
import type { PlaceOrderDto } from "./orders.dto";

@Injectable()
export class OrdersService {
  constructor(private ds: DataSource, private realtime: RealtimeGateway) {}

  /** Customer QR se order — kitchen screen pe foran pohanchta hai */
  async place(dto: PlaceOrderDto) {
    const r = await this.ds.getRepository(Restaurant).findOne({ where: { id: dto.restaurantId } });
    if (!r) throw new NotFoundException("Restaurant nahi mila");
    // agla order number: sab se bara number + 1
    const [{ max }] = await this.ds.query(`SELECT COALESCE(MAX(CAST(SUBSTRING("number" FROM '[0-9]+$') AS INT)), 1000) AS max FROM "orders"`);
    const order = this.ds.getRepository(Order).create({
      id: uid("ord"), number: `DF-${Number(max) + 1}`, restaurantId: r.id, table: dto.type === "dine-in" || !dto.type ? dto.table ?? "—" : "—",
      type: dto.type ?? "dine-in", customer: dto.customer ?? "Guest", items: dto.items, total: dto.total, status: "pending", payment: "unpaid",
      createdAt: new Date(), seating: dto.seating ?? "",
    });
    await this.ds.getRepository(Order).insert(order as never);
    this.realtime.emitRestaurant(r.id, "order:new", order);
    this.realtime.emitAll("db:changed", { collections: ["orders"], clientId: null });
    return order;
  }

  async setField(id: string, patch: { status?: string; payment?: string }) {
    const repo = this.ds.getRepository(Order);
    const o = await repo.findOne({ where: { id } });
    if (!o) throw new NotFoundException("Order nahi mila");
    await repo.update({ id }, patch);
    const updated = { ...o, ...patch };
    this.realtime.emitRestaurant(o.restaurantId, "order:updated", updated);
    this.realtime.emitAll("db:changed", { collections: ["orders"], clientId: null });
    return updated;
  }

  /** Kitchen display ke liye active orders */
  live(restaurantId?: string) {
    return this.ds.getRepository(Order).find({
      where: { status: In(["pending", "accepted", "preparing", "ready"]), ...(restaurantId ? { restaurantId } : {}) },
      order: { createdAt: "ASC" },
    });
  }
}
