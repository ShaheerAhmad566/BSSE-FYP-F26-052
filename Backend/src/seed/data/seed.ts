// Frontend (app/_lib/seed.ts) wala hi demo data — database seed ke liye
import type {
  DB, Restaurant, MenuCategory, MenuItem, DiningTable, Staff, Order, OrderStatus, OrderType, Reservation, StockItem,
  Rider, Delivery, Invoice, Transaction, MenuTemplate, RoleKey, PosSettings, PaymentSettings,
} from "./types";
import { DEFAULT_PERMISSIONS, FEATURE_PRESETS, allFeatures } from "./features";
import { DEFAULT_THEMES } from "./themes";

// Simple seeded random so demo data looks the same every reset
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export const defaultPos = (): PosSettings => ({
  taxPercent: 16, serviceCharge: 5, currency: "PKR", receiptHeader: "Thank you for dining with us!", receiptFooter: "Powered by DineFlow",
  printerName: "Thermal 80mm", autoPrint: true, roundOff: true, allowSplitBill: true, allowRefunds: false, requireManagerForDiscount: true, invoicePrefix: "INV",
});

export const defaultPayments = (on = true): PaymentSettings => ({
  cash: on, card: on, jazzcash: false, easypaisa: false, cod: false, payAtTable: on,
  jazzcashNumber: "", easypaisaNumber: "", bankName: "", accountTitle: "", iban: "",
});

export function featuresFromPreset(presetId: string): Record<string, boolean> {
  const preset = FEATURE_PRESETS.find((p) => p.id === presetId);
  const base = allFeatures(false);
  preset?.keys.forEach((k) => (base[k] = true));
  return base;
}

export const MENU_TEMPLATES: MenuTemplate[] = [
  {
    id: "tpl_fast", name: "Fast Food Starter", cuisine: "Fast Food", description: "Burgers, fries, wings aur drinks",
    categories: [
      { name: "Burgers", items: [{ name: "Zinger Burger", price: 650 }, { name: "Beef Smash Burger", price: 890 }, { name: "Chicken Cheese Burger", price: 720 }] },
      { name: "Sides", items: [{ name: "French Fries", price: 350 }, { name: "Chicken Wings (6)", price: 690 }, { name: "Nuggets (8)", price: 550 }] },
      { name: "Drinks", items: [{ name: "Soft Drink", price: 150 }, { name: "Mint Margarita", price: 390 }] },
    ],
  },
  {
    id: "tpl_desi", name: "Desi Dhaba", cuisine: "Desi / Pakistani", description: "Karahi, handi, tandoor aur lassi",
    categories: [
      { name: "Karahi & Handi", items: [{ name: "Chicken Karahi (Half)", price: 1450 }, { name: "Mutton Karahi (Half)", price: 2600 }, { name: "Chicken White Handi", price: 1650 }] },
      { name: "Tandoor", items: [{ name: "Roghni Naan", price: 80 }, { name: "Garlic Naan", price: 120 }, { name: "Roti", price: 30 }] },
      { name: "Drinks", items: [{ name: "Lassi", price: 220 }, { name: "Doodh Patti", price: 120 }] },
    ],
  },
  {
    id: "tpl_pizza", name: "Pizza House", cuisine: "Pizza", description: "Pizzas, pastas aur garlic bread",
    categories: [
      { name: "Pizzas", items: [{ name: "Margherita Pizza", price: 1200 }, { name: "Chicken Tikka Pizza", price: 1450 }, { name: "Fajita Pizza", price: 1450 }] },
      { name: "Pasta", items: [{ name: "Alfredo Pasta", price: 990 }, { name: "Arrabbiata", price: 890 }] },
      { name: "Sides", items: [{ name: "Garlic Bread", price: 390 }, { name: "Cheese Sticks", price: 550 }] },
    ],
  },
  {
    id: "tpl_cafe", name: "Cafe & Bakery", cuisine: "Cafe", description: "Coffee, shakes, sandwiches aur desserts",
    categories: [
      { name: "Coffee", items: [{ name: "Cappuccino", price: 550 }, { name: "Latte", price: 590 }, { name: "Iced Americano", price: 520 }] },
      { name: "Bites", items: [{ name: "Club Sandwich", price: 750 }, { name: "Croissant", price: 380 }] },
      { name: "Desserts", items: [{ name: "Chocolate Lava Cake", price: 650 }, { name: "Cheesecake", price: 720 }] },
    ],
  },
  {
    id: "tpl_bbq", name: "BBQ Grill", cuisine: "BBQ", description: "Tikka, seekh kabab, malai boti",
    categories: [
      { name: "BBQ", items: [{ name: "Chicken Tikka", price: 650 }, { name: "Seekh Kabab (4)", price: 890 }, { name: "Malai Boti", price: 950 }, { name: "Beef Behari Boti", price: 1100 }] },
      { name: "Breads", items: [{ name: "Naan", price: 60 }, { name: "Paratha", price: 90 }] },
      { name: "Drinks", items: [{ name: "Fresh Lime", price: 200 }, { name: "Soft Drink", price: 150 }] },
    ],
  },
];

interface RSeed { id: string; name: string; cuisine: string; city: string; status: Restaurant["status"]; planId: string; themeId: string; tpl: string; owner: string; preset: string; tables: number; founded: number; months: number }

const R_SEEDS: RSeed[] = [
  { id: "r_shan", name: "Shan-e-Punjab", cuisine: "Desi / Pakistani", city: "Dera Ghazi Khan", status: "live", planId: "plan_pro", themeId: "th_desi", tpl: "tpl_desi", owner: "Haji Aslam", preset: "full", tables: 12, founded: 2014, months: 11 },
  { id: "r_burger", name: "Burger Lab DGK", cuisine: "Fast Food", city: "Dera Ghazi Khan", status: "live", planId: "plan_standard", themeId: "th_spicy", tpl: "tpl_fast", owner: "Usman Tariq", preset: "standard", tables: 10, founded: 2019, months: 9 },
  { id: "r_bbq", name: "BBQ Tonight", cuisine: "BBQ", city: "Lahore", status: "live", planId: "plan_enterprise", themeId: "th_charcoal", tpl: "tpl_bbq", owner: "Kamran Sheikh", preset: "full", tables: 16, founded: 2008, months: 12 },
  { id: "r_aroma", name: "Cafe Aroma", cuisine: "Cafe", city: "Multan", status: "testing", planId: "plan_free", themeId: "th_coffee", tpl: "tpl_cafe", owner: "Sana Malik", preset: "standard", tables: 8, founded: 2021, months: 3 },
  { id: "r_pizza", name: "Pizza Point", cuisine: "Pizza", city: "Dera Ghazi Khan", status: "onboarding", planId: "plan_free", themeId: "th_lemon", tpl: "tpl_pizza", owner: "Bilal Ahmed", preset: "basic", tables: 0, founded: 2022, months: 0 },
  { id: "r_dragon", name: "Dragon Wok", cuisine: "Chinese", city: "Islamabad", status: "suspended", planId: "plan_standard", themeId: "th_royal", tpl: "tpl_fast", owner: "Ali Raza", preset: "delivery", tables: 6, founded: 2017, months: 6 },
];

const NAMES = ["Ahmed", "Fatima", "Hamza", "Ayesha", "Zain", "Maryam", "Ali", "Hira", "Usman", "Sara", "Bilal", "Noor", "Saad", "Iqra", "Hassan", "Amna"];
const STAFF_NAMES = ["Imran Khan", "Asif Ali", "Shahid Iqbal", "Rizwan Ahmed", "Nadeem Abbas", "Farhan Javed", "Waqas Hussain", "Adeel Raza", "Junaid Akhtar", "Tahir Mehmood"];

export function createSeed(): DB {
  const rand = rng(42);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
  const now = Date.now();
  const daysAgo = (d: number, h = 0) => new Date(now - d * 86400000 - h * 3600000).toISOString();
  const dateOnly = (d: number) => new Date(now + d * 86400000).toISOString().slice(0, 10);

  const restaurants: Restaurant[] = R_SEEDS.map((s) => ({
    id: s.id, name: s.name, slug: s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
    tagline: s.cuisine + " at its best", owner: s.owner, email: `${s.owner.split(" ")[1]?.toLowerCase() ?? "owner"}@${s.id.slice(2)}.pk`,
    phone: `0300-${Math.floor(1000000 + rand() * 8999999)}`, city: s.city, address: `Main Boulevard, ${s.city}`, cuisine: s.cuisine,
    status: s.status, planId: s.planId, themeId: s.themeId, font: DEFAULT_THEMES.find((t) => t.id === s.themeId)?.font ?? "Poppins", logo: "", cover: "",
    story: `${s.name} ${s.founded} mein ek chhoti si dukaan se shuru hua. Aaj yeh ${s.city} ke mashhoor restaurants mein se ek hai.`,
    foundedYear: s.founded, openingTime: "12:00", closingTime: "23:59", areas: ["Main Hall", "Family Hall", "Rooftop"],
    createdAt: daysAgo(s.months * 30 + 5), features: featuresFromPreset(s.preset),
    permissions: JSON.parse(JSON.stringify(DEFAULT_PERMISSIONS)) as Record<RoleKey, string[]>,
    pos: defaultPos(), payments: defaultPayments(s.status !== "onboarding"),
    brandingDone: s.status !== "onboarding", featuresDone: s.status !== "onboarding",
  }));

  const categories: MenuCategory[] = [];
  const items: MenuItem[] = [];
  R_SEEDS.forEach((s) => {
    if (s.status === "onboarding") return;
    const tpl = MENU_TEMPLATES.find((t) => t.id === s.tpl)!;
    tpl.categories.forEach((c, ci) => {
      const catId = `cat_${s.id}_${ci}`;
      categories.push({ id: catId, restaurantId: s.id, name: c.name, sort: ci + 1, active: true });
      c.items.forEach((it, ii) => {
        items.push({
          id: `item_${s.id}_${ci}_${ii}`, restaurantId: s.id, categoryId: catId, name: it.name, description: `Fresh ${it.name.toLowerCase()} — chef special`,
          price: it.price, image: "", available: rand() > 0.12, variants: ci === 0 ? "Regular, Large" : "", addons: ci === 0 ? "Extra Cheese, Extra Sauce" : "",
          prepTime: 10 + Math.floor(rand() * 20), isVeg: rand() > 0.7, popular: ii === 0,
        });
      });
    });
  });

  const tables: DiningTable[] = [];
  R_SEEDS.forEach((s) => {
    for (let i = 1; i <= s.tables; i++) {
      tables.push({
        id: `tbl_${s.id}_${i}`, restaurantId: s.id, number: `T-${String(i).padStart(2, "0")}`,
        area: i <= s.tables / 2 ? "Main Hall" : i <= s.tables * 0.8 ? "Family Hall" : "Rooftop",
        capacity: [2, 4, 4, 6, 8][i % 5], status: (["free", "occupied", "free", "reserved"] as const)[i % 4],
      });
    }
  });

  const staff: Staff[] = [];
  const roleCycle: RoleKey[] = ["manager", "cashier", "kitchen", "kitchen", "waiter", "waiter", "rider"];
  R_SEEDS.forEach((s, si) => {
    staff.push({ id: `stf_${s.id}_o`, restaurantId: s.id, name: s.owner, email: `owner@${s.id.slice(2)}.pk`, phone: "0301-5550000", role: "owner", active: true, pin: "1234", joinedAt: daysAgo(s.months * 30) });
    if (s.status === "onboarding") return;
    roleCycle.slice(0, 4 + (si % 3)).forEach((role, i) => {
      const n = STAFF_NAMES[(si * 3 + i) % STAFF_NAMES.length];
      staff.push({ id: `stf_${s.id}_${i}`, restaurantId: s.id, name: n, email: `${n.split(" ")[0].toLowerCase()}@${s.id.slice(2)}.pk`, phone: `0302-${4000000 + si * 100 + i}`, role, active: i !== 5, pin: String(1000 + i * 7), joinedAt: daysAgo(s.months * 25) });
    });
  });

  const statuses: OrderStatus[] = ["completed", "completed", "completed", "served", "completed", "cancelled"];
  const liveStatuses: OrderStatus[] = ["pending", "accepted", "preparing", "ready", "served", "completed"];
  const types: OrderType[] = ["dine-in", "dine-in", "dine-in", "takeaway", "delivery"];
  const pays: Order["payment"][] = ["cash", "card", "cash", "jazzcash", "easypaisa"];
  const seatings = ["Single", "Couple", "Friends", "Family"];
  const orders: Order[] = [];
  let num = 1000;
  const active = R_SEEDS.filter((s) => s.months > 0);
  for (let i = 0; i < 520; i++) {
    const s = pick(active);
    const day = Math.floor(Math.pow(rand(), 1.6) * Math.min(s.months * 30, 360));
    const type = pick(types);
    const st = day === 0 ? pick(liveStatuses) : pick(statuses);
    orders.push({
      id: `ord_${i}`, number: `DF-${++num}`, restaurantId: s.id, table: type === "dine-in" ? `T-${String(1 + Math.floor(rand() * Math.max(s.tables, 1))).padStart(2, "0")}` : "—",
      type, customer: pick(NAMES), items: 1 + Math.floor(rand() * 6), total: Math.round((600 + rand() * 5200) / 10) * 10,
      status: st, payment: st === "cancelled" ? "unpaid" : type === "delivery" ? "cod" : ["pending", "accepted", "preparing"].includes(st) ? "unpaid" : pick(pays),
      createdAt: daysAgo(day, Math.floor(rand() * 10)), seating: pick(seatings),
    });
  }
  // guarantee some orders today
  for (let i = 0; i < 14; i++) {
    const s = active[i % active.length];
    orders.push({
      id: `ord_t${i}`, number: `DF-${++num}`, restaurantId: s.id, table: `T-0${1 + (i % 8)}`, type: i % 5 === 4 ? "delivery" : "dine-in",
      customer: NAMES[i % NAMES.length], items: 2 + (i % 4), total: 900 + i * 230, status: liveStatuses[i % liveStatuses.length],
      payment: i % 3 === 0 ? "unpaid" : "cash", createdAt: new Date(now - i * 1500000).toISOString(), seating: seatings[i % 4],
    });
  }
  orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const reservations: Reservation[] = Array.from({ length: 16 }, (_, i) => {
    const s = active[i % active.length];
    return {
      id: `res_${i}`, restaurantId: s.id, customer: NAMES[(i + 3) % NAMES.length] + " " + ["Khan", "Malik", "Raza", "Shah"][i % 4],
      phone: `0333-${2000000 + i * 137}`, guests: 2 + (i % 6), date: dateOnly((i % 7) - 2), time: ["19:00", "20:30", "13:00", "21:00"][i % 4],
      table: `T-0${1 + (i % 6)}`, status: (["confirmed", "pending", "seated", "cancelled", "confirmed", "no-show"] as const)[i % 6], notes: i % 3 === 0 ? "Birthday celebration" : "",
    };
  });

  const stockNames: [string, string, number][] = [["Chicken", "kg", 650], ["Beef", "kg", 1100], ["Cooking Oil", "litre", 520], ["Flour", "kg", 140], ["Cheese", "kg", 1800], ["Tomatoes", "kg", 160], ["Burger Buns", "pcs", 35], ["Coffee Beans", "kg", 4200], ["Milk", "litre", 220], ["Potatoes", "kg", 90]];
  const stock: StockItem[] = [];
  active.forEach((s, si) => {
    stockNames.slice(si % 3, (si % 3) + 7).forEach(([name, unit, cost], i) => {
      const q = Math.round(rand() * 60);
      stock.push({
        id: `stk_${s.id}_${i}`, restaurantId: s.id, name, unit, quantity: q, minLevel: 10, costPerUnit: cost,
        expiry: dateOnly(Math.floor(rand() * 40) - 3), supplier: ["Al-Madina Traders", "Fresh Farms", "City Wholesale"][i % 3], wasted: Math.round(rand() * 6),
      });
    });
  });

  const riders: Rider[] = Array.from({ length: 7 }, (_, i) => ({
    id: `rid_${i}`, restaurantId: active[i % active.length].id, name: STAFF_NAMES[(i + 4) % STAFF_NAMES.length], phone: `0345-${3000000 + i * 91}`,
    vehicle: i % 3 === 0 ? "Bike - Honda 125" : "Bike - CD 70", plate: `DGK-${1200 + i * 17}`, status: (["available", "on-delivery", "offline"] as const)[i % 3],
    deliveries: 40 + Math.floor(rand() * 300), rating: Math.round((3.8 + rand() * 1.2) * 10) / 10,
  }));

  const deliveries: Delivery[] = orders.filter((o) => o.type === "delivery").slice(0, 18).map((o, i) => ({
    id: `dlv_${i}`, orderNumber: o.number, restaurantId: o.restaurantId, riderId: riders[i % riders.length].id, customer: o.customer,
    address: ["Block 12, DG Khan", "Model Town", "Gulberg III", "Cantt Area", "Satellite Town"][i % 5],
    status: i < 4 ? (["assigned", "picked", "on-the-way", "assigned"] as const)[i] : (["delivered", "delivered", "delivered", "failed"] as const)[i % 4],
    eta: 15 + (i % 4) * 8, amount: o.total, createdAt: o.createdAt,
  }));

  const plans = [
    { id: "plan_free", name: "Free (Collaboration)", price: 0, period: "free" as const, description: "FYP collaboration period — bilkul free", features: FEATURE_PRESETS[0].keys, maxTables: 10, maxStaff: 5, popular: false, active: true },
    { id: "plan_standard", name: "Standard", price: 4999, period: "monthly" as const, description: "Chhote aur medium restaurants ke liye", features: FEATURE_PRESETS[1].keys, maxTables: 25, maxStaff: 15, popular: true, active: true },
    { id: "plan_pro", name: "Pro", price: 9999, period: "monthly" as const, description: "AI features aur delivery ke saath", features: FEATURE_PRESETS[2].keys.filter((k) => k !== "cameraMonitoring"), maxTables: 60, maxStaff: 40, popular: false, active: true },
    { id: "plan_enterprise", name: "Enterprise", price: 99999, period: "yearly" as const, description: "Chains aur multi-branch ke liye, sab kuch", features: FEATURE_PRESETS[2].keys, maxTables: 999, maxStaff: 999, popular: false, active: true },
  ];

  const invoices: Invoice[] = [];
  let inv = 100;
  restaurants.filter((r) => r.planId !== "plan_free").forEach((r) => {
    const plan = plans.find((p) => p.id === r.planId)!;
    for (let m = 0; m < 4; m++) {
      invoices.push({
        id: `inv_${r.id}_${m}`, number: `DF-INV-${++inv}`, restaurantId: r.id, planId: plan.id, amount: plan.price,
        issueDate: dateOnly(-m * 30), dueDate: dateOnly(-m * 30 + 10),
        status: m === 0 ? (r.status === "suspended" ? "overdue" : "unpaid") : r.status === "suspended" && m === 1 ? "overdue" : "paid", notes: "",
      });
    }
  });

  const gateways = [
    { id: "gw_jazz", name: "JazzCash", type: "Mobile Wallet", enabled: true, mode: "test" as const, merchantId: "MC12345", apiKey: "", commission: 1.5 },
    { id: "gw_easy", name: "EasyPaisa", type: "Mobile Wallet", enabled: true, mode: "test" as const, merchantId: "EP99881", apiKey: "", commission: 1.5 },
    { id: "gw_stripe", name: "Stripe", type: "Card", enabled: false, mode: "test" as const, merchantId: "", apiKey: "", commission: 2.9 },
    { id: "gw_card", name: "Bank Card Terminal", type: "Card (POS machine)", enabled: true, mode: "live" as const, merchantId: "HBL-POS-01", apiKey: "", commission: 2 },
    { id: "gw_cash", name: "Cash", type: "Manual", enabled: true, mode: "live" as const, merchantId: "", apiKey: "", commission: 0 },
  ];

  const transactions: Transaction[] = orders.filter((o) => ["card", "jazzcash", "easypaisa"].includes(o.payment)).slice(0, 40).map((o, i) => ({
    id: `txn_${i}`, restaurantId: o.restaurantId, gatewayId: o.payment === "card" ? "gw_card" : o.payment === "jazzcash" ? "gw_jazz" : "gw_easy",
    amount: o.total, status: i % 13 === 5 ? "failed" : i % 17 === 3 ? "refunded" : "success", reference: `TXN${880000 + i * 37}`, createdAt: o.createdAt,
  }));

  return {
    restaurants, categories, items, tables, staff, discounts: [
      { id: "dis_1", restaurantId: "r_shan", name: "Family Friday", code: "FAMILY15", type: "percent", value: 15, minOrder: 3000, appliesTo: "All items", startDate: dateOnly(-10), endDate: dateOnly(30), active: true },
      { id: "dis_2", restaurantId: "r_burger", name: "Student Deal", code: "STUDENT", type: "fixed", value: 200, minOrder: 1000, appliesTo: "Burgers", startDate: dateOnly(-30), endDate: dateOnly(60), active: true },
      { id: "dis_3", restaurantId: "r_bbq", name: "Weekend BBQ Night", code: "BBQ20", type: "percent", value: 20, minOrder: 5000, appliesTo: "BBQ", startDate: dateOnly(-5), endDate: dateOnly(5), active: true },
      { id: "dis_4", restaurantId: "r_aroma", name: "Happy Hour Coffee", code: "HAPPY", type: "percent", value: 10, minOrder: 0, appliesTo: "Coffee", startDate: dateOnly(-60), endDate: dateOnly(-2), active: false },
    ],
    orders, reservations, stock, riders, deliveries, plans, invoices, gateways, transactions,
    themes: DEFAULT_THEMES.map((t) => ({ ...t })),
    templates: MENU_TEMPLATES.map((t) => JSON.parse(JSON.stringify(t)) as MenuTemplate),
    games: [
      { id: "gm_ludo", name: "Ludo Star", type: "online-paid", price: 50, players: "2-4", description: "Table pe baithay doston ke saath Ludo", active: true, restaurants: ["r_shan", "r_bbq", "r_burger"], plays: 842 },
      { id: "gm_snake", name: "Snake & Ladder", type: "offline", price: 0, players: "2-4", description: "Classic saanp seerhi", active: true, restaurants: ["r_shan", "r_bbq", "r_burger", "r_aroma"], plays: 1290 },
      { id: "gm_tic", name: "Tic Tac Toe", type: "offline", price: 0, players: "2", description: "Quick 2-player game", active: true, restaurants: ["r_shan", "r_burger", "r_aroma"], plays: 2210 },
      { id: "gm_quiz", name: "Food Quiz", type: "offline", price: 0, players: "1-6", description: "Khaane ke baare mein mazedaar sawal", active: true, restaurants: ["r_shan", "r_bbq"], plays: 640 },
      { id: "gm_carrom", name: "Carrom Online", type: "online-paid", price: 80, players: "2-4", description: "Online carrom board", active: false, restaurants: [], plays: 120 },
      { id: "gm_memory", name: "Memory Match", type: "offline", price: 0, players: "1", description: "Bachon ke liye cards match", active: true, restaurants: ["r_shan", "r_aroma"], plays: 980 },
    ],
    agreements: [
      { id: "agr_1", restaurantId: "r_shan", title: "Restaurant Collaboration & Software Use Agreement", version: "v2", startDate: dateOnly(-300), endDate: dateOnly(65), status: "signed", signedBy: "Haji Aslam", fileName: "shan-agreement.pdf", freeUse: true },
      { id: "agr_2", restaurantId: "r_burger", title: "Restaurant Collaboration & Software Use Agreement", version: "v2", startDate: dateOnly(-250), endDate: dateOnly(115), status: "signed", signedBy: "Usman Tariq", fileName: "burgerlab-agreement.pdf", freeUse: true },
      { id: "agr_3", restaurantId: "r_bbq", title: "Restaurant Collaboration & Software Use Agreement", version: "v1", startDate: dateOnly(-360), endDate: dateOnly(5), status: "signed", signedBy: "Kamran Sheikh", fileName: "bbq-agreement.pdf", freeUse: false },
      { id: "agr_4", restaurantId: "r_aroma", title: "Restaurant Collaboration & Software Use Agreement", version: "v2", startDate: dateOnly(-20), endDate: dateOnly(345), status: "sent", signedBy: "", fileName: "", freeUse: true },
      { id: "agr_5", restaurantId: "r_pizza", title: "Restaurant Collaboration & Software Use Agreement", version: "v2", startDate: dateOnly(0), endDate: dateOnly(365), status: "draft", signedBy: "", fileName: "", freeUse: true },
    ],
    tickets: [
      { id: "tk_1", number: "TK-1001", restaurantId: "r_burger", subject: "Kitchen screen pe order late aa raha hai", category: "Technical", priority: "high", status: "open", assignee: "Azfar Rehman", createdAt: daysAgo(0, 3), message: "Kabhi kabhi order 1-2 minute late show hota hai KDS pe.", replies: [] },
      { id: "tk_2", number: "TK-1002", restaurantId: "r_shan", subject: "Naya menu item add karna hai", category: "Menu", priority: "low", status: "resolved", assignee: "Khawar Abbas", createdAt: daysAgo(3), message: "Mutton Pulao menu mein add kar dein.", replies: [{ id: "rp1", from: "Khawar Abbas", message: "Add kar diya gaya hai.", at: daysAgo(2) }] },
      { id: "tk_3", number: "TK-1003", restaurantId: "r_bbq", subject: "QR codes dobara print karne hain", category: "QR / Tables", priority: "medium", status: "in-progress", assignee: "Sohaib Ahmed", createdAt: daysAgo(1), message: "Rooftop ke 4 naye tables ke QR chahiye.", replies: [] },
      { id: "tk_4", number: "TK-1004", restaurantId: "r_dragon", subject: "Account suspend kyun hua?", category: "Billing", priority: "urgent", status: "open", assignee: "", createdAt: daysAgo(0, 6), message: "Hamara system band ho gaya hai, please check karein.", replies: [] },
      { id: "tk_5", number: "TK-1005", restaurantId: "r_aroma", subject: "Card payment test karni hai", category: "Payments", priority: "medium", status: "open", assignee: "Shaheer Ahmed", createdAt: daysAgo(2), message: "Card machine connect karne mein madad chahiye.", replies: [] },
    ],
    announcements: [
      { id: "an_1", title: "Naya feature: AI Voice Agent", message: "Ab aap ke customers wait ke dauran AI se baat kar sakte hain.", audience: "All restaurants", restaurants: [], channel: "In-app", status: "sent", scheduledAt: "", createdAt: daysAgo(4) },
      { id: "an_2", title: "Scheduled maintenance", message: "Sunday raat 2 se 3 baje tak system update hoga.", audience: "All restaurants", restaurants: [], channel: "In-app + SMS", status: "scheduled", scheduledAt: dateOnly(5), createdAt: daysAgo(1) },
    ],
    notifications: [
      { id: "nt_1", title: "Naya support ticket", message: "Dragon Wok ne urgent ticket khola hai", type: "danger", read: false, createdAt: daysAgo(0, 6), link: "/support" },
      { id: "nt_2", title: "Invoice overdue", message: "Dragon Wok ki invoice overdue hai", type: "warning", read: false, createdAt: daysAgo(0, 9), link: "/billing" },
      { id: "nt_3", title: "Agreement expire ho raha hai", message: "BBQ Tonight ka agreement 5 din mein khatam", type: "warning", read: false, createdAt: daysAgo(1), link: "/agreements" },
      { id: "nt_4", title: "Restaurant live ho gaya", message: "Burger Lab DGK ab live hai", type: "success", read: true, createdAt: daysAgo(5), link: "/restaurants/r_burger" },
      { id: "nt_5", title: "Low stock alert", message: "Kai restaurants mein stock kam hai", type: "info", read: true, createdAt: daysAgo(2), link: "/stock" },
    ],
    team: [
      { id: "tm_1", name: "Mohiyo Din", email: "mohiyodin27@gmail.com", phone: "0300-0000000", role: "super-admin", active: true, lastActive: daysAgo(0) },
      { id: "tm_2", name: "Azfar Rehman", email: "azfar@dineflow.pk", phone: "0301-1111111", role: "admin", active: true, lastActive: daysAgo(0, 2) },
      { id: "tm_3", name: "Khawar Abbas", email: "khawar@dineflow.pk", phone: "0302-2222222", role: "support", active: true, lastActive: daysAgo(1) },
      { id: "tm_4", name: "Sohaib Ahmed", email: "sohaib@dineflow.pk", phone: "0303-3333333", role: "developer", active: true, lastActive: daysAgo(0, 5) },
      { id: "tm_5", name: "Shaheer Ahmed", email: "shaheer@dineflow.pk", phone: "0304-4444444", role: "sales", active: true, lastActive: daysAgo(2) },
    ],
    logs: [
      { id: "lg_1", user: "Mohiyo Din", action: "Restaurant add kiya", target: "Pizza Point", module: "Restaurants", createdAt: daysAgo(0, 1) },
      { id: "lg_2", user: "Azfar Rehman", action: "Theme change ki", target: "BBQ Tonight → Charcoal BBQ", module: "Branding", createdAt: daysAgo(0, 4) },
      { id: "lg_3", user: "Mohiyo Din", action: "Restaurant suspend kiya", target: "Dragon Wok", module: "Restaurants", createdAt: daysAgo(1) },
      { id: "lg_4", user: "Khawar Abbas", action: "Menu item add kiya", target: "Shan-e-Punjab / Mutton Pulao", module: "Menu", createdAt: daysAgo(2) },
      { id: "lg_5", user: "Sohaib Ahmed", action: "Features update kiye", target: "Burger Lab DGK", module: "Feature Access", createdAt: daysAgo(3) },
    ],
    settings: {
      platformName: "DineFlow", supportEmail: "support@dineflow.pk", supportPhone: "0300-0000000", website: "dineflow.pk", address: "Superior University, Pakistan",
      currency: "PKR", currencySymbol: "Rs", timezone: "Asia/Karachi", language: "English", dateFormat: "DD MMM YYYY",
      defaultTax: 16, defaultServiceCharge: 5, taxName: "GST", ntn: "",
      qrDomain: "dineflow.pk/r", qrStyle: "rounded", qrColor: "#1F2937", qrShowLogo: true, qrLabel: "Scan to order",
      welcomeEmail: "Assalam o Alaikum {owner}, DineFlow pe {restaurant} ka system tayyar hai!", invoiceEmail: "Aap ki invoice {number} — Rs {amount}, due {date}.",
      smsOrderReady: "{restaurant}: Aap ka order {number} tayyar hai!", smsReservation: "{restaurant}: {date} {time} ki booking confirm.",
      minPasswordLength: 8, requireSpecialChar: true, sessionTimeout: 60, twoFactor: false, loginAttempts: 5,
      openaiKey: "", mapsKey: "", stripeKey: "", smsKey: "", elevenlabsKey: "",
      autoBackup: true, backupFrequency: "daily", lastBackup: daysAgo(0, 8), maintenanceMode: false, allowSignups: false,
    },
    ai: {
      voiceEnabled: true, voiceName: "Ayesha (Female, Urdu)", voiceLanguage: "Urdu + English", personality: "Friendly aur mazaahiya, chhoti chhoti baatein",
      maxMinutes: 10, questions: ["Aap ki hobbies kya hain?", "Aaj kis khushi mein aaye hain?", "Aap ka favourite khaana kya hai?", "Kya aap ne kabhi khud khaana banaya hai?"],
      advisorEnabled: true, advisorModel: "Claude / GPT (LLM API)", strategyEnabled: true, voiceOrdering: false, monthlyLimit: 5000,
      usage: { r_shan: 1840, r_bbq: 2650, r_burger: 920, r_aroma: 140 },
    },
    profile: { name: "Mohiyo Din", email: "mohiyodin27@gmail.com", phone: "0300-0000000", role: "Super Admin", avatar: "", bio: "DineFlow FYP — Group Leader", notifyEmail: true, notifyPush: true, notifyTickets: true },
  };
}
