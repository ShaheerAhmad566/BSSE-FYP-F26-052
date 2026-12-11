import type { RoleKey } from "./types";

export interface FeatureDef { key: string; label: string; description: string; group: string; beta?: boolean }

export const FEATURE_GROUPS = ["Customer (QR)", "Operations", "AI & Engagement", "Payments", "Business"] as const;

export const FEATURES: FeatureDef[] = [
  { key: "qrOrdering", label: "QR Ordering", description: "Customers scan the table QR code and order", group: "Customer (QR)" },
  { key: "dineIn", label: "Dine-in", description: "Order while seated at the table", group: "Customer (QR)" },
  { key: "takeaway", label: "Takeaway", description: "Order ahead and pick up", group: "Customer (QR)" },
  { key: "seatingQuestion", label: "Seating Question", description: "Ask whether guests are a couple, friends, family or single", group: "Customer (QR)" },
  { key: "waitTimer", label: "Wait Time Timer", description: "Estimated order arrival time", group: "Customer (QR)" },
  { key: "restaurantStory", label: "Restaurant Story", description: "Restaurant history and growth", group: "Customer (QR)" },
  { key: "otherRestaurants", label: "Browse Other Restaurants", description: "Browse other restaurants on the platform", group: "Customer (QR)" },
  { key: "feedback", label: "Feedback & Ratings", description: "Review after the order", group: "Customer (QR)" },
  { key: "reservations", label: "Reservations", description: "Table booking system", group: "Customer (QR)" },

  { key: "pos", label: "POS (Cashier)", description: "Billing, receipts, closing orders", group: "Operations" },
  { key: "kds", label: "Kitchen Display (KDS)", description: "Table-wise orders on the kitchen screen", group: "Operations" },
  { key: "waiterApp", label: "Waiter App", description: "Ready alerts and serving", group: "Operations" },
  { key: "delivery", label: "Delivery", description: "Home delivery orders", group: "Operations" },
  { key: "riderApp", label: "Rider App", description: "Rider assignment and live tracking", group: "Operations" },
  { key: "stock", label: "Stock Management", description: "Inventory, expiry, low-stock alerts", group: "Operations" },
  { key: "offlineMode", label: "Offline Mode", description: "Offline orders + auto sync", group: "Operations" },
  { key: "cameraMonitoring", label: "Camera Monitoring", description: "CCTV + mobile cameras, AI activity alerts and recorded clips", group: "Operations", beta: true },

  { key: "aiVoiceAgent", label: "AI Voice Agent", description: "Fun conversations with customers while they wait", group: "AI & Engagement" },
  { key: "aiVoiceOrdering", label: "AI Voice Ordering", description: "Order by voice", group: "AI & Engagement" },
  { key: "aiAdvisor", label: "AI Business Advisor", description: "AI insights for the owner", group: "AI & Engagement" },
  { key: "strategyGuide", label: "Strategy Guide", description: "Business guidance for customers", group: "AI & Engagement" },
  { key: "games", label: "Offline Games", description: "Free games while waiting", group: "AI & Engagement" },
  { key: "paidGames", label: "Online Paid Games", description: "Paid games like Ludo", group: "AI & Engagement" },

  { key: "cashPayment", label: "Cash Payment", description: "Cash collection", group: "Payments" },
  { key: "cardPayment", label: "Card at Table", description: "Card payment at the table", group: "Payments" },
  { key: "onlinePayment", label: "Online Payment", description: "JazzCash / EasyPaisa", group: "Payments" },
  { key: "cod", label: "Cash on Delivery", description: "Cash on delivery", group: "Payments" },

  { key: "discounts", label: "Discounts & Offers", description: "Promo codes and automatic discounts", group: "Business" },
  { key: "analytics", label: "Analytics", description: "Sales, peak hours, top items", group: "Business" },
  { key: "loyalty", label: "Loyalty Points", description: "Customer rewards (future)", group: "Business", beta: true },
];

export const ROLES: { key: RoleKey; label: string }[] = [
  { key: "owner", label: "Owner" },
  { key: "manager", label: "Manager" },
  { key: "cashier", label: "Cashier" },
  { key: "kitchen", label: "Kitchen" },
  { key: "waiter", label: "Waiter" },
  { key: "rider", label: "Rider" },
];

export const PERMISSIONS: { key: string; label: string }[] = [
  { key: "viewDashboard", label: "View dashboard" },
  { key: "manageMenu", label: "Menu manage" },
  { key: "manageTables", label: "Tables & QR" },
  { key: "manageStaff", label: "Staff manage" },
  { key: "viewOrders", label: "View orders" },
  { key: "updateOrders", label: "Order status update" },
  { key: "processPayments", label: "Payment lena" },
  { key: "refunds", label: "Refund / void" },
  { key: "manageDiscounts", label: "Discounts" },
  { key: "manageStock", label: "Stock" },
  { key: "manageReservations", label: "Reservations" },
  { key: "manageDelivery", label: "Delivery" },
  { key: "viewAnalytics", label: "Analytics" },
  { key: "useAIAdvisor", label: "AI Advisor" },
  { key: "editSettings", label: "Settings" },
];

export const DEFAULT_PERMISSIONS: Record<RoleKey, string[]> = {
  owner: PERMISSIONS.map((p) => p.key),
  manager: ["viewDashboard", "manageMenu", "manageTables", "manageStaff", "viewOrders", "updateOrders", "processPayments", "manageDiscounts", "manageStock", "manageReservations", "manageDelivery", "viewAnalytics"],
  cashier: ["viewOrders", "processPayments", "manageReservations"],
  kitchen: ["viewOrders", "updateOrders", "manageStock"],
  waiter: ["viewOrders", "updateOrders", "manageReservations"],
  rider: ["manageDelivery"],
};

export function allFeatures(on = true): Record<string, boolean> {
  return Object.fromEntries(FEATURES.map((f) => [f.key, on]));
}

export const FEATURE_PRESETS: { id: string; name: string; keys: string[] }[] = [
  { id: "basic", name: "Basic QR Dine-in", keys: ["qrOrdering", "dineIn", "seatingQuestion", "waitTimer", "pos", "kds", "cashPayment", "feedback"] },
  { id: "standard", name: "Standard Restaurant", keys: ["qrOrdering", "dineIn", "takeaway", "seatingQuestion", "waitTimer", "restaurantStory", "feedback", "reservations", "pos", "kds", "waiterApp", "stock", "games", "cashPayment", "cardPayment", "onlinePayment", "discounts", "analytics"] },
  { id: "full", name: "Full DineFlow (everything)", keys: FEATURES.map((f) => f.key) },
  { id: "delivery", name: "Delivery Focused", keys: ["qrOrdering", "takeaway", "delivery", "riderApp", "pos", "kds", "cod", "onlinePayment", "cashPayment", "discounts", "analytics"] },
];

export const CUISINES = ["Fast Food", "Desi / Pakistani", "BBQ", "Chinese", "Pizza", "Cafe", "Continental", "Seafood", "Bakery", "Fine Dining"];
export const CITIES = ["Dera Ghazi Khan", "Lahore", "Multan", "Karachi", "Islamabad", "Faisalabad", "Rawalpindi", "Bahawalpur"];
export const FONTS = ["Poppins", "Inter", "Playfair Display", "Montserrat", "Nunito", "Lora", "Raleway", "Roboto"];
const SERIF_FONTS = ["Playfair Display", "Lora"];
/** CSS font-family stack for a theme font (quoted, with a proper fallback) */
export function fontStack(font?: string) {
  const f = font || "Poppins";
  return `"${f}", ${SERIF_FONTS.includes(f) ? "Georgia, serif" : "system-ui, sans-serif"}`;
}
/** Google Fonts stylesheet that loads every selectable theme font */
export const FONTS_URL = "https://fonts.googleapis.com/css2?" + FONTS.map((f) => `family=${f.replace(/ /g, "+")}:wght@400;500;600;700;800`).join("&") + "&display=swap";
