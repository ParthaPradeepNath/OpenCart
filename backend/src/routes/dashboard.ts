import type { FastifyInstance } from "fastify";

import * as controller from "../controllers/dashboard.controller";

export async function dashboardRoutes(app: FastifyInstance) {
  app.get("/dashboard/summary", controller.getDashboardSummary);
}
