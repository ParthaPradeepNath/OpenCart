import { db } from "../db/client";
import { storeSettings } from "../db/schema";

export const DEFAULT_SETTINGS = {
  store: {
    name: "OpenCart Store",
    email: "hello@opencart.dev",
    phone: "",
    currency: "INR",
    region: "United States",
    timezone: "Asia/Calcutta",
    domain: "opencart.dev",
    customDomain: "",
    guestCheckout: true,
    termsCheckbox: true,
    paymentProvider: "stripe",
    paymentMode: "test",
  },
  notifications: {
    newOrder: true,
    lowStock: true,
    refund: true,
    weeklyDigest: false,
  },
  taxes: [
    { region: "United States", rate: 8 },
    { region: "European Union", rate: 19 },
    { region: "India", rate: 18 },
  ],
};

export type SettingsShape = typeof DEFAULT_SETTINGS;

export async function readSettings(): Promise<SettingsShape> {
  const rows = await db.select().from(storeSettings);
  const stored = Object.fromEntries(
    rows.map((row) => [row.key, row.value])
  ) as Record<string, unknown>;
  return {
    store: { ...DEFAULT_SETTINGS.store, ...((stored.store as object) ?? {}) },
    notifications: {
      ...DEFAULT_SETTINGS.notifications,
      ...((stored.notifications as object) ?? {}),
    },
    taxes: (stored.taxes as SettingsShape["taxes"]) ?? DEFAULT_SETTINGS.taxes,
  };
}

const EU_COUNTRIES = new Set([
  "Austria",
  "Belgium",
  "Bulgaria",
  "Croatia",
  "Cyprus",
  "Czechia",
  "Denmark",
  "Estonia",
  "Finland",
  "France",
  "Germany",
  "Greece",
  "Hungary",
  "Ireland",
  "Italy",
  "Latvia",
  "Lithuania",
  "Luxembourg",
  "Malta",
  "Netherlands",
  "Poland",
  "Portugal",
  "Romania",
  "Slovakia",
  "Slovenia",
  "Spain",
  "Sweden",
]);

export function taxRegionFor(country?: string | null) {
  const name = (country ?? "").trim();
  if (!name) return null;
  if (/^(in|ind|india)$/i.test(name)) return "India";
  if (/^(us|usa|united states|united states of america)$/i.test(name))
    return "United States";
  if (/^(eu|european union)$/i.test(name) || EU_COUNTRIES.has(name))
    return "European Union";
  return null;
}

export function taxRateFor(
  taxes: SettingsShape["taxes"],
  country?: string | null
) {
  const region = taxRegionFor(country);
  if (!region) return 0;
  const rate = taxes.find((entry) => entry.region === region)?.rate ?? 0;
  return Number.isFinite(rate) && rate > 0 ? rate : 0;
}

export function taxCentsFor(taxableCents: number, ratePercent: number) {
  if (taxableCents <= 0 || ratePercent <= 0) return 0;
  return Math.round((taxableCents * ratePercent) / 100);
}
