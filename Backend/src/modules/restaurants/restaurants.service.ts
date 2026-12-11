import { Injectable, NotFoundException } from "@nestjs/common";
import { DataSource, MoreThanOrEqual } from "typeorm";
import { DiningTable, MenuCategory, MenuItem, Order, Restaurant, Staff, Theme } from "../../entities";

@Injectable()
export class RestaurantsService {
  constructor(private ds: DataSource) {}

  /** Customer QR app ke liye public menu: restaurant + theme + active menu */
  async publicMenu(slug: string, tableNumber?: string) {
    const r = await this.ds.getRepository(Restaurant).findOne({ where: { slug } });
    if (!r || r.status === "suspended") throw new NotFoundException("Restaurant not found or unavailable");
    const [theme, categories, items, table] = await Promise.all([
      this.ds.getRepository(Theme).findOne({ where: { id: r.themeId } }),
      this.ds.getRepository(MenuCategory).find({ where: { restaurantId: r.id, active: true }, order: { sort: "ASC" } }),
      this.ds.getRepository(MenuItem).find({ where: { restaurantId: r.id, available: true } }),
      tableNumber ? this.ds.getRepository(DiningTable).findOne({ where: { restaurantId: r.id, number: tableNumber } }) : null,
    ]);
    const { pos, payments, permissions, ...publicInfo } = r;
    void pos; void permissions;
    return { restaurant: { ...publicInfo, paymentMethods: payments }, theme, categories, items, table };
  }

  /** Restaurant ki summary (dashboard / owner app) */
  async summary(id: string) {
    const r = await this.ds.getRepository(Restaurant).findOne({ where: { id } });
    if (!r) throw new NotFoundException("Restaurant not found");
    const since = new Date(); since.setHours(0, 0, 0, 0);
    const [todayOrders, items, tables, staff] = await Promise.all([
      this.ds.getRepository(Order).find({ where: { restaurantId: id, createdAt: MoreThanOrEqual(since) } }),
      this.ds.getRepository(MenuItem).count({ where: { restaurantId: id } }),
      this.ds.getRepository(DiningTable).count({ where: { restaurantId: id } }),
      this.ds.getRepository(Staff).count({ where: { restaurantId: id } }),
    ]);
    const valid = todayOrders.filter((o) => o.status !== "cancelled");
    return {
      restaurant: r,
      today: { orders: valid.length, revenue: valid.reduce((s, o) => s + o.total, 0), live: todayOrders.filter((o) => ["pending", "accepted", "preparing", "ready"].includes(o.status)).length },
      counts: { items, tables, staff },
    };
  }
}
