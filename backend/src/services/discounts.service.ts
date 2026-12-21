import { pageOf, paginationSchema } from "@opencart/shared";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { db } from "../db/client";
import { discounts } from "../db/schema";
import { recordAudit } from "../lib/audit";
import { requireRole } from "../middleware/require-role";

export function statusOf(row: {
  enabled: boolean;
  startsAt: Date;
  endsAt: Date | null;
}): string {
  if (!row.enabled) return "disabled";
  const now = Date.now();
  if (new Date(row.startsAt).getTime() > now) return "scheduled";
  if (row.endsAt && new Date(row.endsAt).getTime() < now) return "expired";
  return "active";
}
