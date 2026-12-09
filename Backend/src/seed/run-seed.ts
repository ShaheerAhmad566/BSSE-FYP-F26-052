// npm run seed — database ko demo data se reset karta hai
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../app.module";
import { SeedService } from "../modules/seed/seed.service";

async function main() {
  process.env.AUTO_SEED = "false";
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ["error", "warn"] });
  await app.get(SeedService).run();
  console.log("✔ Demo data database mein daal diya gaya");
  await app.close();
}
void main();
