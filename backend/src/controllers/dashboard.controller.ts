import type {
  BestSeller,
  DashboardSummary,
  DateRange,
  Kpi,
  ProfitPoint,
  WeekdayActivity,
} from "@opencart/shared";
import { and, gte, lte, sql } from "drizzle-orm";
import type { FastifyInstance, FastifyRequest } from "fastify";

import { db } from "../db/client";
import { customers, dailyMetrics } from "../db/schema";
import {
  buildDashboardSummary,
  resolveRange,
} from "../services/dashboard.service";

export async function getDashboardSummary(request: FastifyRequest) {
  const query = request.query as {
    preset?: string;
    from?: string;
    to?: string;
  };
  const range = resolveRange(query.preset, query.from, query.to);
  return buildDashboardSummary(range);
}
