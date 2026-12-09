import { randomBytes } from "crypto";

export function uid(prefix = "id"): string {
  return `${prefix}_${Date.now().toString(36)}${randomBytes(3).toString("hex")}`;
}
