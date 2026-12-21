import type { FastifyInstance } from "fastify";

import * as controller from "../controllers/settings.controller";

export async function settingsRoutes(app: FastifyInstance) {
  app.get("/settings", controller.getSettings);
  app.patch("/settings", controller.patchSettings);
  app.get("/team", controller.getTeam);
  app.patch("/team/:id", controller.patchTeamId);
  app.get("/audit", controller.getAudit);
  app.get("/settings/export", controller.getSettingsExport);
}
