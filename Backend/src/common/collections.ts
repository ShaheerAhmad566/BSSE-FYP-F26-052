import type { EntityTarget, ObjectLiteral } from "typeorm";
import {
  Restaurant, MenuCategory, MenuItem, DiningTable, Staff, Discount, Order, Reservation, StockItem, Rider, Delivery,
  Plan, Invoice, Gateway, Transaction, Theme, MenuTemplate, Game, Agreement, Ticket, Announcement, Notification, TeamMember, ActivityLog,
} from "../entities";

export interface CollectionDef { name: string; entity: EntityTarget<ObjectLiteral>; orderBy: "createdAt" | "seq" | "sort" }

// Frontend ke collection naam → database entity.
// Yeh order dependency order bhi hai: parents pehle (insert), children pehle (delete).
export const COLLECTIONS: CollectionDef[] = [
  { name: "restaurants", entity: Restaurant, orderBy: "seq" },
  { name: "categories", entity: MenuCategory, orderBy: "sort" },
  { name: "items", entity: MenuItem, orderBy: "seq" },
  { name: "tables", entity: DiningTable, orderBy: "seq" },
  { name: "staff", entity: Staff, orderBy: "seq" },
  { name: "discounts", entity: Discount, orderBy: "seq" },
  { name: "orders", entity: Order, orderBy: "createdAt" },
  { name: "reservations", entity: Reservation, orderBy: "seq" },
  { name: "stock", entity: StockItem, orderBy: "seq" },
  { name: "riders", entity: Rider, orderBy: "seq" },
  { name: "deliveries", entity: Delivery, orderBy: "seq" },
  { name: "plans", entity: Plan, orderBy: "seq" },
  { name: "invoices", entity: Invoice, orderBy: "seq" },
  { name: "gateways", entity: Gateway, orderBy: "seq" },
  { name: "transactions", entity: Transaction, orderBy: "createdAt" },
  { name: "themes", entity: Theme, orderBy: "seq" },
  { name: "templates", entity: MenuTemplate, orderBy: "seq" },
  { name: "games", entity: Game, orderBy: "seq" },
  { name: "agreements", entity: Agreement, orderBy: "seq" },
  { name: "tickets", entity: Ticket, orderBy: "seq" },
  { name: "announcements", entity: Announcement, orderBy: "seq" },
  { name: "notifications", entity: Notification, orderBy: "createdAt" },
  { name: "team", entity: TeamMember, orderBy: "seq" },
  { name: "logs", entity: ActivityLog, orderBy: "createdAt" },
];

export const SECTION_KEYS = ["settings", "ai", "profile"] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

export function getCollection(name: string): CollectionDef | undefined {
  return COLLECTIONS.find((c) => c.name === name);
}
