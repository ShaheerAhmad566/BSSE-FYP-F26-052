import { Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { DataSource } from "typeorm";
import * as bcrypt from "bcryptjs";
import { createSeed } from "../../seed/data/seed";
import { Setting, TeamMember, Theme } from "../../entities";
import { DEFAULT_THEMES } from "../../seed/data/themes";
import { fixEnglish } from "../../seed/english-fix";
import { SyncService } from "../sync/sync.service";

export const DEFAULT_PASSWORD = "dineflow123";

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private logger = new Logger("Seed");
  constructor(private ds: DataSource, private sync: SyncService, private config: ConfigService) {}

  // Empty database → insert demo data (disable with AUTO_SEED=false)
  async onApplicationBootstrap() {
    if (this.config.get("AUTO_SEED") === "false") return;
    const has = await this.ds.getRepository(Setting).count();
    if (!has) {
      this.logger.log("Database is empty — inserting demo data...");
      await this.run();
      this.logger.log("Demo data ready ✔");
    }
    await this.ensureThemes();
    try {
      const n = await fixEnglish(this.ds);
      if (n) this.logger.log(`Converted ${n} old demo rows to English ✔`);
    } catch (e) { this.logger.warn(`English fix skipped: ${(e as Error).message}`); }
  }

  // Adds any built-in theme that is missing from an existing database (keeps edited/custom themes as they are)
  async ensureThemes() {
    const repo = this.ds.getRepository(Theme);
    const have = new Set((await repo.find({ select: { id: true } })).map((t) => t.id));
    const missing = DEFAULT_THEMES.filter((t) => !have.has(t.id));
    if (missing.length) {
      await repo.save(missing.map((t) => repo.create(t as Partial<Theme>)));
      this.logger.log(`Added ${missing.length} new built-in themes ✔`);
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
