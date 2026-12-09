import type { RoleKey } from "./types";

export interface FeatureDef { key: string; label: string; description: string; group: string; beta?: boolean }

export const FEATURE_GROUPS = ["Customer (QR)", "Operations", "AI & Engagement", "Payments", "Business"] as const;

export const FEATURES: FeatureDef[] = [
  { key: "qrOrdering", label: "QR Ordering", description: "Customer table ka QR scan karke order kare", group: "Customer (QR)" },
  { key: "dineIn", label: "Dine-in", description: "Table pe baith kar order", group: "Customer (QR)" },
  { key: "takeaway", label: "Takeaway", description: "Order ahead aur pickup", group: "Customer (QR)" },
  { key: "seatingQuestion", label: "Seating Question", description: "Couple, friends, family, single poochna", group: "Customer (QR)" },
  { key: "waitTimer", label: "Wait Time Timer", description: "Order aane ka estimated time", group: "Customer (QR)" },
  { key: "restaurantStory", label: "Restaurant Story", description: "Restaurant ki history aur growth", group: "Customer (QR)" },
  { key: "otherRestaurants", label: "Browse Other Restaurants", description: "Platform ke doosray restaurants dekhna", group: "Customer (QR)" },
  { key: "feedback", label: "Feedback & Ratings", description: "Order ke baad review", group: "Customer (QR)" },
  { key: "reservations", label: "Reservations", description: "Table booking system", group: "Customer (QR)" },

  { key: "pos", label: "POS (Cashier)", description: "Billing, receipts, closing orders", group: "Operations" },
  { key: "kds", label: "Kitchen Display (KDS)", description: "Kitchen screen pe table-wise orders", group: "Operations" },
  { key: "waiterApp", label: "Waiter App", description: "Ready alerts aur serving", group: "Operations" },
  { key: "delivery", label: "Delivery", description: "Home delivery orders", group: "Operations" },
  { key: "riderApp", label: "Rider App", description: "Rider assignment aur live tracking", group: "Operations" },
  { key: "stock", label: "Stock Management", description: "Inventory, expiry, low-stock alerts", group: "Operations" },
  { key: "offlineMode", label: "Offline Mode", description: "Internet ke baghair orders + auto sync", group: "Operations" },
  { key: "cameraMonitoring", label: "Camera Monitoring", description: "Customer activity aur waiter behaviour", group: "Operations", beta: true },

  { key: "aiVoiceAgent", label: "AI Voice Agent", description: "Wait ke dauran customer se fun baatein", group: "AI & Engagement" },
  { key: "aiVoiceOrdering", label: "AI Voice Ordering", description: "Awaaz se order dena", group: "AI & Engagement" },
  { key: "aiAdvisor", label: "AI Business Advisor", description: "Owner ke liye AI insights", group: "AI & Engagement" },
  { key: "strategyGuide", label: "Strategy Guide", description: "Customer ke liye business guidance", group: "AI & Engagement" },
  { key: "games", label: "Offline Games", description: "Wait ke dauran free games", group: "AI & Engagement" },
  { key: "paidGames", label: "Online Paid Games", description: "Ludo jaise paid games", group: "AI & Engagement" },

  { key: "cashPayment", label: "Cash Payment", description: "Cash collect karna", group: "Payments" },
  { key: "cardPayment", label: "Card at Table", description: "Table pe card swipe", group: "Payments" },
  { key: "onlinePayment", label: "Online Payment", description: "JazzCash / EasyPaisa", group: "Payments" },
  { key: "cod", label: "Cash on Delivery", description: "Delivery pe cash", group: "Payments" },

  { key: "discounts", label: "Discounts & Offers", description: "Promo codes aur automatic discounts", group: "Business" },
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
  { key: "viewDashboard", label: "Dashboard dekhna" },
  { key: "manageMenu", label: "Menu manage" },
  { key: "manageTables", label: "Tables & QR" },
  { key: "manageStaff", label: "Staff manage" },
  { key: "viewOrders", label: "Orders dekhna" },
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
  { id: "full", name: "Full DineFlow (sab kuch)", keys: FEATURES.map((f) => f.key) },
  { id: "delivery", name: "Delivery Focused", keys: ["qrOrdering", "takeaway", "delivery", "riderApp", "pos", "kds", "cod", "onlinePayment", "cashPayment", "discounts", "analytics"] },
];

export const CUISINES = ["Fast Food", "Desi / Pakistani", "BBQ", "Chinese", "Pizza", "Cafe", "Continental", "Seafood", "Bakery", "Fine Dining"];
export const CITIES = ["Dera Ghazi Khan", "Lahore", "Multan", "Karachi", "Islamabad", "Faisalabad", "Rawalpindi", "Bahawalpur"];
export const FONTS = ["Poppins", "Inter", "Playfair Display", "Montserrat", "Nunito", "Lora", "Raleway", "Roboto"];
