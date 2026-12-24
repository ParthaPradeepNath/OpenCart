import { Router } from "express";

import * as controller from "../controllers/content.controller";

export const contentRoutes = Router();
contentRoutes.get("/content", controller.getContent);
contentRoutes.get("/content/:id", controller.getContentId);
contentRoutes.post("/content", controller.postContent);
contentRoutes.patch("/content/:id", controller.patchContentId);
contentRoutes.delete("/content/:id", controller.deleteContentId);
contentRoutes.get("/content/counts", controller.getContentCounts);
