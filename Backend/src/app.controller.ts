import { Controller, Get } from "@nestjs/common";
import { DataSource } from "typeorm";
import { Public } from "./common/public.decorator";

@Controller()
export class AppController {
  constructor(private ds: DataSource) {}

  /** GET /api — health check */
  @Public()
  @Get()
  async health() {
    let db = "down";
    try { await this.ds.query("SELECT 1"); db = "up"; } catch { /* db down */ }
    return { name: "DineFlow API", status: "ok", database: db, time: new Date().toISOString() };
  }
}
