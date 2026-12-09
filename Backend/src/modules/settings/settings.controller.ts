import { BadRequestException, Body, Controller, Get, Param, Put } from "@nestjs/common";
import { DataSource } from "typeorm";
import { SECTION_KEYS } from "../../common/collections";
import { Setting } from "../../entities";
import { RealtimeGateway } from "../realtime/realtime.gateway";

/** GET/PUT /api/settings/:key — key: settings | ai | profile */
@Controller("settings")
export class SettingsController {
  constructor(private ds: DataSource, private realtime: RealtimeGateway) {}

  private check(key: string) {
    if (!SECTION_KEYS.includes(key as never)) throw new BadRequestException("key: settings | ai | profile");
  }

  @Get(":key")
  async get(@Param("key") key: string) {
    this.check(key);
    return (await this.ds.getRepository(Setting).findOne({ where: { key } }))?.value ?? {};
  }

  @Put(":key")
  async put(@Param("key") key: string, @Body() body: Record<string, unknown>) {
    this.check(key);
    const repo = this.ds.getRepository(Setting);
    const cur = (await repo.findOne({ where: { key } }))?.value ?? {};
    const value = { ...cur, ...(body ?? {}) };
    await repo.save({ key, value });
    this.realtime.emitAll("db:changed", { collections: [key], clientId: null });
    return value;
  }
}
