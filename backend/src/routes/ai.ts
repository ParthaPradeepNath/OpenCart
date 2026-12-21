import type { FastifyInstance } from "fastify";

import * as controller from "../controllers/ai.controller";

export async function aiRoutes(app: FastifyInstance) {
  app.get("/ai/status", controller.getAiStatus);
  app.post("/ai/chat", controller.postAiChat);
  app.post("/ai/seo", controller.postAiSeo);
  app.post("/ai/fraud", controller.postAiFraud);
  app.post("/ai/ads", controller.postAiAds);
  app.post("/ai/feedback", controller.postAiFeedback);
  app.get("/ai/history", controller.getAiHistory);
  app.get("/ai/usage", controller.getAiUsage);
}
