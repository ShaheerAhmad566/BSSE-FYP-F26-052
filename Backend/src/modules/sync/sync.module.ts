import { Module } from "@nestjs/common";
import { SyncController } from "./sync.controller";
import { SyncService } from "./sync.service";
import { SeedService } from "../seed/seed.service";

@Module({ controllers: [SyncController], providers: [SyncService, SeedService], exports: [SyncService, SeedService] })
export class SyncModule {}
