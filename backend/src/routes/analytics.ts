import { Router } from "express";

import * as controller from "../controllers/analytics.controller";

export const analyticsRoutes = Router();
analyticsRoutes.get("/analytics/traffic", controller.getAnalyticsTraffic);
analyticsRoutes.get("/analytics/funnel", controller.getAnalyticsFunnel);
analyticsRoutes.get("/analytics/cohorts", controller.getAnalyticsCohorts);
analyticsRoutes.get(
  "/analytics/top-products",
  controller.getAnalyticsTopProducts
);
