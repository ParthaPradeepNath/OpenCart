import { Router } from "express";

import * as controller from "../controllers/settings.controller";

export const settingsRoutes = Router();
settingsRoutes.get("/settings", controller.getSettings);
settingsRoutes.patch("/settings", controller.patchSettings);
settingsRoutes.get("/team", controller.getTeam);
settingsRoutes.patch("/team/:id", controller.patchTeamId);
settingsRoutes.get("/audit", controller.getAudit);
settingsRoutes.get("/settings/export", controller.getSettingsExport);
