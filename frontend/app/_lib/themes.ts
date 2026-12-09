import type { Theme } from "./types";

// 15 customer-side themes (restaurant ke QR menu ke liye). Admin panel ki apni ek fixed theme hai.
export const DEFAULT_THEMES: Theme[] = [
  { id: "th_coral", name: "Coral Sunset", primary: "#E8603C", accent: "#F4A261", background: "#FFF6F2", surface: "#FFFFFF", text: "#2B1D18", radius: 16, font: "Poppins", dark: false },
  { id: "th_royal", name: "Royal Purple", primary: "#6D28D9", accent: "#F59E0B", background: "#FAF5FF", surface: "#FFFFFF", text: "#1E1B4B", radius: 14, font: "Montserrat", dark: false },
  { id: "th_spicy", name: "Spicy Red", primary: "#DC2626", accent: "#FACC15", background: "#FFF7ED", surface: "#FFFFFF", text: "#3B0D0D", radius: 12, font: "Poppins", dark: false },
  { id: "th_ocean", name: "Ocean Blue", primary: "#0284C7", accent: "#14B8A6", background: "#F0F9FF", surface: "#FFFFFF", text: "#0C2A3E", radius: 16, font: "Inter", dark: false },
  { id: "th_forest", name: "Fresh Forest", primary: "#15803D", accent: "#84CC16", background: "#F0FDF4", surface: "#FFFFFF", text: "#14301F", radius: 14, font: "Nunito", dark: false },
  { id: "th_midnight", name: "Midnight Grill", primary: "#F97316", accent: "#22C55E", background: "#0F172A", surface: "#1E293B", text: "#F1F5F9", radius: 14, font: "Montserrat", dark: true },
  { id: "th_coffee", name: "Coffee House", primary: "#7C4A2D", accent: "#D4A373", background: "#FBF5EF", surface: "#FFFFFF", text: "#2E1B10", radius: 18, font: "Lora", dark: false },
  { id: "th_gold", name: "Luxury Gold", primary: "#B8860B", accent: "#1F2937", background: "#FFFBEB", surface: "#FFFFFF", text: "#1F1A0E", radius: 10, font: "Playfair Display", dark: false },
  { id: "th_mint", name: "Mint Fresh", primary: "#0D9488", accent: "#F472B6", background: "#F0FDFA", surface: "#FFFFFF", text: "#123332", radius: 20, font: "Nunito", dark: false },
  { id: "th_rose", name: "Rose Bakery", primary: "#DB2777", accent: "#FBBF24", background: "#FDF2F8", surface: "#FFFFFF", text: "#3F0D24", radius: 20, font: "Raleway", dark: false },
  { id: "th_charcoal", name: "Charcoal BBQ", primary: "#EF4444", accent: "#F59E0B", background: "#18181B", surface: "#27272A", text: "#FAFAFA", radius: 12, font: "Roboto", dark: true },
  { id: "th_lemon", name: "Lemon Zest", primary: "#CA8A04", accent: "#16A34A", background: "#FEFCE8", surface: "#FFFFFF", text: "#2A2306", radius: 16, font: "Poppins", dark: false },
  { id: "th_sky", name: "Sky Cafe", primary: "#2563EB", accent: "#F97316", background: "#EFF6FF", surface: "#FFFFFF", text: "#172554", radius: 18, font: "Inter", dark: false },
  { id: "th_desi", name: "Desi Dhaba", primary: "#C2410C", accent: "#15803D", background: "#FFF7ED", surface: "#FFFBF5", text: "#3A1A06", radius: 8, font: "Lora", dark: false },
  { id: "th_neon", name: "Neon Night", primary: "#A855F7", accent: "#06B6D4", background: "#09090B", surface: "#18181B", text: "#F4F4F5", radius: 16, font: "Montserrat", dark: true },
];
