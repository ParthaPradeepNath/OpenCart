import type { FastifyInstance } from "fastify";

import * as controller from "../controllers/analytics.controller";

export async function analyticsRoutes(app: FastifyInstance) {
  app.get("/analytics/traffic", controller.getAnalyticsTraffic);
  app.get("/analytics/funnel", controller.getAnalyticsFunnel);
  app.get("/analytics/cohorts", controller.getAnalyticsCohorts);
  app.get("/analytics/top-products", controller.getAnalyticsTopProducts);
}
