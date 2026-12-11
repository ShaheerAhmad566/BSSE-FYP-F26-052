import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ENTITIES } from "./entities";
import { AppController } from "./app.controller";
import { JwtAuthGuard } from "./common/jwt-auth.guard";
import { RealtimeModule } from "./modules/realtime/realtime.module";
import { AuthModule } from "./modules/auth/auth.module";
import { OrdersModule } from "./modules/orders/orders.module";
import { RestaurantsModule } from "./modules/restaurants/restaurants.module";
import { AiModule } from "./modules/ai/ai.module";
import { SettingsModule } from "./modules/settings/settings.module";
import { SyncModule } from "./modules/sync/sync.module";
import { CrudModule } from "./modules/crud/crud.module";
import { CameraModule } from "./modules/camera/camera.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const url = config.get<string>("DATABASE_URL");
        const ssl = config.get("DB_SSL") === "true" || /sslmode=require|neon\.tech/.test(url ?? "");
        return {
          type: "postgres" as const,
          url,
          entities: ENTITIES,
          // Tables khud ban jati hain (FYP ke liye aasan). Production mein DB_SYNC=false + migrations.
          synchronize: config.get("DB_SYNC") !== "false",
          ssl: ssl ? { rejectUnauthorized: false } : false,
          extra: { max: 10 },
        };
      },
    }),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({ secret: config.get("JWT_SECRET") || "dineflow-dev-secret", signOptions: { expiresIn: "7d" } }),
    }),
    RealtimeModule,
    // specific routes pehle...
    AuthModule,
    OrdersModule,
    RestaurantsModule,
    AiModule,
    SettingsModule,
    SyncModule,
    CameraModule,
    // ...generic /:resource CRUD sab se aakhir mein
    CrudModule,
  ],
  controllers: [AppController],
  providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }],
})
export class AppModule {}
