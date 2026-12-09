import { Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { DataSource } from "typeorm";
import * as bcrypt from "bcryptjs";
import { createSeed } from "../../seed/data/seed";
import { Setting, TeamMember } from "../../entities";
import { SyncService } from "../sync/sync.service";

export const DEFAULT_PASSWORD = "dineflow123";

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private logger = new Logger("Seed");
  constructor(private ds: DataSource, private sync: SyncService, private config: ConfigService) {}

  // Database khaali ho to demo data khud daal do (AUTO_SEED=false se band)
  async onApplicationBootstrap() {
    if (this.config.get("AUTO_SEED") === "false") return;
    const has = await this.ds.getRepository(Setting).count();
    if (!has) {
      this.logger.log("Database khaali hai — demo data daal rahe hain...");
      await this.run();
      this.logger.log("Demo data tayyar ✔");
    }
  }

  async run() {
    const data = createSeed() as unknown as Record<string, unknown>;
    const hash = await bcrypt.hash(DEFAULT_PASSWORD, 10);
    await this.sync.replaceAll(data, async (em) => {
      await em.getRepository(TeamMember).createQueryBuilder().update().set({ passwordHash: hash }).execute();
    });
  }
}
