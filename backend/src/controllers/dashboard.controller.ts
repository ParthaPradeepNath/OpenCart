import type { FastifyRequest } from "fastify";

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
