import type { DB, Restaurant } from "./types";
import { uid } from "./utils";

const RELATED = ["categories", "items", "tables", "staff", "discounts", "orders", "reservations", "stock", "riders", "deliveries", "invoices", "transactions", "agreements", "tickets"] as const;

// Restaurant delete karne pe us ka saara data bhi delete
export function deleteRestaurantCascade(db: DB, id: string): DB {
  const next: DB = { ...db, restaurants: db.restaurants.filter((r) => r.id !== id) };
  RELATED.forEach((k) => {
    (next as unknown as Record<string, { restaurantId: string }[]>)[k] = (db[k] as { restaurantId: string }[]).filter((x) => x.restaurantId !== id);
  });
  next.games = db.games.map((g) => ({ ...g, restaurants: g.restaurants.filter((r) => r !== id) }));
  return next;
}

// Restaurant ki copy (menu, tables, settings ke saath — orders ke baghair)
export function duplicateRestaurant(db: DB, id: string): DB {
  const src = db.restaurants.find((r) => r.id === id);
  if (!src) return db;
  const nid = uid("r");
  const copy: Restaurant = { ...JSON.parse(JSON.stringify(src)), id: nid, name: src.name + " (Copy)", slug: src.slug + "-copy", status: "onboarding", createdAt: new Date().toISOString() };
  const catMap: Record<string, string> = {};
  const cats = db.categories.filter((c) => c.restaurantId === id).map((c) => { const n = uid("cat"); catMap[c.id] = n; return { ...c, id: n, restaurantId: nid }; });
  const items = db.items.filter((i) => i.restaurantId === id).map((i) => ({ ...i, id: uid("itm"), restaurantId: nid, categoryId: catMap[i.categoryId] ?? i.categoryId }));
  const tables = db.tables.filter((t) => t.restaurantId === id).map((t) => ({ ...t, id: uid("tbl"), restaurantId: nid, status: "free" as const }));
  return { ...db, restaurants: [copy, ...db.restaurants], categories: [...cats, ...db.categories], items: [...items, ...db.items], tables: [...tables, ...db.tables] };
}

// Menu template restaurant pe apply
export function applyTemplate(db: DB, restaurantId: string, templateId: string, replace: boolean): DB {
  const tpl = db.templates.find((t) => t.id === templateId);
  if (!tpl) return db;
  let categories = db.categories;
  let items = db.items;
  if (replace) {
    categories = categories.filter((c) => c.restaurantId !== restaurantId);
    items = items.filter((i) => i.restaurantId !== restaurantId);
  }
  const start = categories.filter((c) => c.restaurantId === restaurantId).length;
  const newCats = tpl.categories.map((c, i) => ({ id: uid("cat"), restaurantId, name: c.name, sort: start + i + 1, active: true }));
  const newItems = tpl.categories.flatMap((c, i) => c.items.map((it) => ({
    id: uid("itm"), restaurantId, categoryId: newCats[i].id, name: it.name, description: "", price: it.price, image: "",
    available: true, variants: "", addons: "", prepTime: 15, isVeg: false, popular: false,
  })));
  return { ...db, categories: [...newCats, ...categories], items: [...newItems, ...items] };
}
