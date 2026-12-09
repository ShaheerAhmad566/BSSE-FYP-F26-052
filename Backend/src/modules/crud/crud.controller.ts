import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query } from "@nestjs/common";
import { CrudService, type ListQuery } from "./crud.service";

/**
 * Generic REST API — har resource ke liye:
 *   GET    /api/:resource            ?restaurantId=&search=&limit=&offset=
 *   GET    /api/:resource/:id
 *   POST   /api/:resource
 *   PATCH  /api/:resource/:id   (PUT bhi chalta hai)
 *   DELETE /api/:resource/:id
 * Resources: restaurants, categories, items, tables, staff, discounts, orders, reservations, stock, riders,
 * deliveries, plans, invoices, gateways, transactions, themes, templates, games, agreements, tickets,
 * announcements, notifications, team, logs
 */
@Controller()
export class CrudController {
  constructor(private crud: CrudService) {}

  @Get(":resource")
  list(@Param("resource") resource: string, @Query() q: ListQuery) {
    return this.crud.list(resource, q);
  }

  @Get(":resource/:id")
  get(@Param("resource") resource: string, @Param("id") id: string) {
    return this.crud.get(resource, id);
  }

  @Post(":resource")
  create(@Param("resource") resource: string, @Body() body: Record<string, unknown>) {
    return this.crud.create(resource, body ?? {});
  }

  @Patch(":resource/:id")
  update(@Param("resource") resource: string, @Param("id") id: string, @Body() body: Record<string, unknown>) {
    return this.crud.update(resource, id, body ?? {});
  }

  @Put(":resource/:id")
  replace(@Param("resource") resource: string, @Param("id") id: string, @Body() body: Record<string, unknown>) {
    return this.crud.update(resource, id, body ?? {});
  }

  @Delete(":resource/:id")
  remove(@Param("resource") resource: string, @Param("id") id: string) {
    return this.crud.remove(resource, id);
  }
}
