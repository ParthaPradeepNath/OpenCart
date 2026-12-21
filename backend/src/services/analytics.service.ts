import { and, gte, lte, sql } from "drizzle-orm";
import type { FastifyInstance } from "fastify";

import { db } from "../db/client";
import { dailyMetrics } from "../db/schema";
import { resolveWindow } from "./finances.service";

export function rows<T>(result: unknown): T[] {
  if (Array.isArray(result)) return result as T[];
  const value = (result as { rows?: unknown[] }).rows;
  return Array.isArray(value) ? (value as T[]) : [];
}
