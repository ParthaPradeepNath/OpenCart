import { dateRangeQuerySchema } from "@opencart/shared";
import type { FastifyRequest } from "fastify";

import {
  buildDashboardSummary,
  resolveRange,
} from "../services/dashboard.service";

export async function getDashboardSummary(request: FastifyRequest) {
  const query = dateRangeQuerySchema.parse(request.query);
  const range = resolveRange(query.preset, query.from, query.to);
  return buildDashboardSummary(range);
}
