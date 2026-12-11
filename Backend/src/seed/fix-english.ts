// npm run fix:english — rewrites old Roman Urdu demo texts in the database to English (also runs automatically on backend start).
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { DataSource } from "typeorm";
import { AppModule } from "../app.module";
import { fixEnglish } from "./english-fix";

async function main() {
  process.env.AUTO_SEED = "false";
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ["error", "warn"] });
  const total = await fixEnglish(app.get(DataSource));
  console.log(`✔ ${total} rows updated to English`);
  await app.close();
}
void main();
