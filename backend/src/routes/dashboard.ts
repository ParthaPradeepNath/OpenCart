import { Router } from "express";

import * as controller from "../controllers/dashboard.controller";

export const dashboardRoutes = Router();
dashboardRoutes.get("/dashboard/summary", controller.getDashboardSummary);
