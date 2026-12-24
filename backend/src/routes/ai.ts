import { Router } from "express";

import * as controller from "../controllers/ai.controller";

export const aiRoutes = Router();
aiRoutes.get("/ai/status", controller.getAiStatus);
aiRoutes.post("/ai/chat", controller.postAiChat);
aiRoutes.post("/ai/seo", controller.postAiSeo);
aiRoutes.post("/ai/fraud", controller.postAiFraud);
aiRoutes.post("/ai/ads", controller.postAiAds);
aiRoutes.post("/ai/feedback", controller.postAiFeedback);
aiRoutes.get("/ai/history", controller.getAiHistory);
aiRoutes.get("/ai/usage", controller.getAiUsage);
