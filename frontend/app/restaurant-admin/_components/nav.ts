// Restaurant Admin Panel ka menu.
// feature = DineFlow Super Admin ne yeh module on kiya ho (Feature Access)
// perm    = staff role ke paas yeh permission ho (Role Permissions)
export interface RANavItem { path: string; label: string; icon: string; feature?: string[]; perm?: string }
export interface RANavGroup { label: string; items: RANavItem[] }

export const RA_NAV: RANavGroup[] = [
  { label: "Main", items: [
    { path: "dashboard", label: "Dashboard", icon: "dashboard", perm: "viewDashboard" },
    { path: "pos", label: "POS / Billing", icon: "receipt", feature: ["pos"], perm: "processPayments" },
    { path: "orders", label: "Orders", icon: "orders", perm: "viewOrders" },
    { path: "kitchen", label: "Kitchen Display", icon: "flame", feature: ["kds"], perm: "updateOrders" },
    { path: "waiter", label: "Waiter Screen", icon: "users", feature: ["waiterApp"], perm: "updateOrders" },
  ] },
  { label: "Manage", items: [
    { path: "menu", label: "Menu", icon: "food", perm: "manageMenu" },
    { path: "tables", label: "Tables & QR", icon: "qr", feature: ["qrOrdering", "dineIn"], perm: "manageTables" },
    { path: "reservations", label: "Reservations", icon: "calendar", feature: ["reservations"], perm: "manageReservations" },
    { path: "delivery", label: "Delivery & Riders", icon: "truck", feature: ["delivery", "riderApp"], perm: "manageDelivery" },
    { path: "stock", label: "Stock / Inventory", icon: "box", feature: ["stock"], perm: "manageStock" },
    { path: "discounts", label: "Discounts & Offers", icon: "percent", feature: ["discounts"], perm: "manageDiscounts" },
    { path: "staff", label: "Staff", icon: "team", perm: "manageStaff" },
  ] },
  { label: "Insights", items: [
    { path: "analytics", label: "Analytics & Reports", icon: "chart", feature: ["analytics"], perm: "viewAnalytics" },
    { path: "ai-advisor", label: "AI Advisor & Alerts", icon: "sparkles", feature: ["aiAdvisor"], perm: "useAIAdvisor" },
    { path: "camera", label: "Camera Monitoring (AI)", icon: "camera", feature: ["cameraMonitoring"], perm: "editSettings" },
  ] },
  { label: "Customers", items: [
    { path: "customer-experience", label: "Customer Experience", icon: "game", perm: "editSettings" },
  ] },
  { label: "Account", items: [
    { path: "plan", label: "Plan & Features", icon: "layers", perm: "editSettings" },
    { path: "support", label: "Help & Support", icon: "help" },
    { path: "activity", label: "Activity Log", icon: "activity", perm: "editSettings" },
    { path: "settings", label: "Settings", icon: "settings", perm: "editSettings" },
  ] },
];

export const RA_ALL = RA_NAV.flatMap((g) => g.items);
