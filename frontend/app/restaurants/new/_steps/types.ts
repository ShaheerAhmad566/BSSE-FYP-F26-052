import type { RoleKey } from "../../../_lib/types";

export interface WizardStaff { name: string; email: string; phone: string; role: RoleKey; pin: string }
export interface WizardItem { name: string; price: number; description: string; isVeg: boolean; image: string }
export interface WizardCategory { name: string; items: WizardItem[] }
export interface WizardArea { name: string; tables: number; capacity: number }

export interface WizardState {
  name: string; owner: string; email: string; phone: string; city: string; address: string; cuisine: string;
  openingTime: string; closingTime: string;
  slug: string; tagline: string; logo: string; cover: string; themeId: string; font: string; story: string; foundedYear: number;
  areas: WizardArea[];
  menuMode: "custom" | "template" | "blank"; templateId: string; menu: WizardCategory[];
  preset: string; features: Record<string, boolean>;
  staff: WizardStaff[];
  planId: string; agreementStatus: "draft" | "sent" | "signed"; freeUse: boolean; agreementMonths: number;
  launchStatus: "onboarding" | "testing" | "live";
}

export interface StepProps { s: WizardState; set: <K extends keyof WizardState>(k: K, v: WizardState[K]) => void; errors: Record<string, string> }
