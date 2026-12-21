import { pageOf, paginationSchema } from "@opencart/shared";
import { desc, eq, sql } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { db } from "../db/client";
import {
  auditLog,
  customers,
  discounts,
  invoices,
  orders,
  products,
  storeSettings,
  user,
} from "../db/schema";
import { recordAudit } from "../lib/audit";
import { requireRole } from "../middleware/require-role";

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
