import { dateRangeQuerySchema } from "@opencart/shared";
import type { Request, Response } from "express";

import {
  buildDashboardSummary,
  resolveRange,
} from "../services/dashboard.service";

export async function getDashboardSummary(
  request: Request,
  response: Response
) {
  const query = dateRangeQuerySchema.parse(request.query);
  const range = resolveRange(query.preset, query.from, query.to);
  response.json(await buildDashboardSummary(range));
  return;
}
