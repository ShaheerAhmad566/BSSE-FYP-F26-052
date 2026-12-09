import { Body, Controller, Get, Post } from "@nestjs/common";
import { SyncService, type SyncPayload } from "./sync.service";
import { SeedService } from "../seed/seed.service";

@Controller()
export class SyncController {
  constructor(private sync: SyncService, private seed: SeedService) {}

  /** GET /api/bootstrap — admin panel ka saara data */
  @Get("bootstrap")
  bootstrap() {
    return this.sync.bootstrap();
  }

  /** POST /api/sync — { upserts: {collection: rows[]}, deletes: {collection: ids[]}, sections: {settings|ai|profile: {...}} } */
  @Post("sync")
  apply(@Body() body: SyncPayload) {
    return this.sync.apply(body ?? {});
  }

  /** POST /api/reset — demo data wapas */
  @Post("reset")
  async reset() {
    await this.seed.run();
    return this.sync.bootstrap();
  }

  /** POST /api/import — backup file se poora data restore */
  @Post("import")
  async import(@Body() body: Record<string, unknown>) {
    await this.sync.replaceAll(body ?? {});
    return this.sync.bootstrap();
  }
}
