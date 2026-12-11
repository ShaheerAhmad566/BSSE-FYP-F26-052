// ===== DineFlow Admin — shared data types =====

export type RestaurantStatus = "live" | "onboarding" | "testing" | "suspended";
export type RoleKey = "owner" | "manager" | "cashier" | "kitchen" | "waiter" | "rider";
export type OrderStatus = "pending" | "accepted" | "preparing" | "ready" | "served" | "completed" | "cancelled";
export type OrderType = "dine-in" | "takeaway" | "delivery";

export interface PosSettings {
  taxPercent: number;
  serviceCharge: number;
  currency: string;
  receiptHeader: string;
  receiptFooter: string;
  printerName: string;
  autoPrint: boolean;
  roundOff: boolean;
  allowSplitBill: boolean;
  allowRefunds: boolean;
  requireManagerForDiscount: boolean;
  invoicePrefix: string;
}

export interface PaymentSettings {
  cash: boolean;
  card: boolean;
  jazzcash: boolean;
  easypaisa: boolean;
  cod: boolean;
  payAtTable: boolean;
  jazzcashNumber: string;
  easypaisaNumber: string;
  bankName: string;
  accountTitle: string;
  iban: string;
}

export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  owner: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  cuisine: string;
  status: RestaurantStatus;
  planId: string;
  themeId: string;
  panelThemeId: string; // restaurant admin panel ki apni theme (owner khud chunta hai)
  font: string;
  logo: string;
  cover: string;
  story: string;
  foundedYear: number;
  openingTime: string;
  closingTime: string;
  areas: string[];
  createdAt: string;
  features: Record<string, boolean>;
  permissions: Record<RoleKey, string[]>;
  pos: PosSettings;
  payments: PaymentSettings;
  brandingDone: boolean;
  featuresDone: boolean;
}

export interface MenuCategory { id: string; restaurantId: string; name: string; sort: number; active: boolean }
export interface MenuItem {
  id: string; restaurantId: string; categoryId: string; name: string; description: string;
  price: number; image: string; available: boolean; variants: string; addons: string; prepTime: number; isVeg: boolean; popular: boolean;
}
export interface DiningTable { id: string; restaurantId: string; number: string; area: string; capacity: number; status: "free" | "occupied" | "reserved" | "inactive" }
export interface Staff { id: string; restaurantId: string; name: string; email: string; phone: string; role: RoleKey; active: boolean; pin: string; joinedAt: string }
export interface Discount {
  id: string; restaurantId: string; name: string; code: string; type: "percent" | "fixed"; value: number;
  minOrder: number; appliesTo: string; startDate: string; endDate: string; active: boolean;
}
export interface Order {
  id: string; number: string; restaurantId: string; table: string; type: OrderType; customer: string; items: number;
  total: number; status: OrderStatus; payment: "cash" | "card" | "jazzcash" | "easypaisa" | "cod" | "unpaid"; createdAt: string; seating: string;
}
export interface Reservation {
  id: string; restaurantId: string; customer: string; phone: string; guests: number; date: string; time: string;
  table: string; status: "pending" | "confirmed" | "seated" | "cancelled" | "no-show"; notes: string;
}
export interface StockItem {
  id: string; restaurantId: string; name: string; unit: string; quantity: number; minLevel: number; costPerUnit: number;
  expiry: string; supplier: string; wasted: number;
}
export interface Rider { id: string; restaurantId: string; name: string; phone: string; vehicle: string; plate: string; status: "available" | "on-delivery" | "offline"; deliveries: number; rating: number }
export interface Delivery {
  id: string; orderNumber: string; restaurantId: string; riderId: string; customer: string; address: string;
  status: "assigned" | "picked" | "on-the-way" | "delivered" | "failed"; eta: number; amount: number; createdAt: string;
}
export interface Plan { id: string; name: string; price: number; period: "monthly" | "yearly" | "free"; description: string; features: string[]; maxTables: number; maxStaff: number; popular: boolean; active: boolean }
export interface Invoice { id: string; number: string; restaurantId: string; planId: string; amount: number; issueDate: string; dueDate: string; status: "paid" | "unpaid" | "overdue" | "cancelled"; notes: string }
export interface Gateway { id: string; name: string; type: string; enabled: boolean; mode: "test" | "live"; merchantId: string; apiKey: string; commission: number }
export interface Transaction { id: string; restaurantId: string; gatewayId: string; amount: number; status: "success" | "failed" | "refunded"; reference: string; createdAt: string }
export interface Theme { id: string; name: string; primary: string; accent: string; background: string; surface: string; text: string; radius: number; font: string; dark: boolean }
export interface MenuTemplate { id: string; name: string; cuisine: string; description: string; categories: { name: string; items: { name: string; price: number }[] }[] }
export interface Game { id: string; name: string; type: "offline" | "online-paid"; price: number; players: string; description: string; active: boolean; restaurants: string[]; plays: number }
export interface Agreement { id: string; restaurantId: string; title: string; version: string; startDate: string; endDate: string; status: "draft" | "sent" | "signed" | "expired"; signedBy: string; fileName: string; freeUse: boolean }
export interface TicketReply { id: string; from: string; message: string; at: string }
export interface Ticket {
  id: string; number: string; restaurantId: string; subject: string; category: string; priority: "low" | "medium" | "high" | "urgent";
  status: "open" | "in-progress" | "resolved" | "closed"; assignee: string; createdAt: string; message: string; replies: TicketReply[];
}
export interface Announcement { id: string; title: string; message: string; audience: string; restaurants: string[]; channel: string; status: "draft" | "scheduled" | "sent"; scheduledAt: string; createdAt: string }
export interface AppNotification { id: string; title: string; message: string; type: "info" | "success" | "warning" | "danger"; read: boolean; createdAt: string; link: string }
export interface TeamMember { id: string; name: string; email: string; phone: string; role: "super-admin" | "admin" | "support" | "developer" | "sales"; active: boolean; lastActive: string }
export interface ActivityLog { id: string; user: string; action: string; target: string; module: string; createdAt: string }

export interface PlatformSettings {
  platformName: string; supportEmail: string; supportPhone: string; website: string; address: string;
  currency: string; currencySymbol: string; timezone: string; language: string; dateFormat: string;
  defaultTax: number; defaultServiceCharge: number; taxName: string; ntn: string;
  qrDomain: string; qrStyle: "classic" | "rounded" | "dots"; qrColor: string; qrShowLogo: boolean; qrLabel: string;
  welcomeEmail: string; invoiceEmail: string; smsOrderReady: string; smsReservation: string;
  minPasswordLength: number; requireSpecialChar: boolean; sessionTimeout: number; twoFactor: boolean; loginAttempts: number;
  openaiKey: string; mapsKey: string; stripeKey: string; smsKey: string; elevenlabsKey: string;
  autoBackup: boolean; backupFrequency: "daily" | "weekly" | "monthly"; lastBackup: string;
  maintenanceMode: boolean; allowSignups: boolean;
}

export interface AISettings {
  voiceEnabled: boolean; voiceName: string; voiceLanguage: string; personality: string; maxMinutes: number;
  questions: string[]; advisorEnabled: boolean; advisorModel: string; strategyEnabled: boolean; voiceOrdering: boolean;
  monthlyLimit: number; usage: Record<string, number>;
}

export interface Profile { name: string; email: string; phone: string; role: string; avatar: string; bio: string; notifyEmail: boolean; notifyPush: boolean; notifyTickets: boolean }

export interface DB {
  restaurants: Restaurant[];
  categories: MenuCategory[];
  items: MenuItem[];
  tables: DiningTable[];
  staff: Staff[];
  discounts: Discount[];
  orders: Order[];
  reservations: Reservation[];
  stock: StockItem[];
  riders: Rider[];
  deliveries: Delivery[];
  plans: Plan[];
  invoices: Invoice[];
  gateways: Gateway[];
  transactions: Transaction[];
  themes: Theme[];
  templates: MenuTemplate[];
  games: Game[];
  agreements: Agreement[];
  tickets: Ticket[];
  announcements: Announcement[];
  notifications: AppNotification[];
  team: TeamMember[];
  logs: ActivityLog[];
  settings: PlatformSettings;
  ai: AISettings;
  profile: Profile;
}

export type CollectionKey = {
  [K in keyof DB]: DB[K] extends { id: string }[] ? K : never;
}[keyof DB];
export type SectionKey = "settings" | "ai" | "profile";
export type Row<K extends CollectionKey> = DB[K][number];
