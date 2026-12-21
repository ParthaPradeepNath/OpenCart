import type { FastifyInstance } from "fastify";

import * as controller from "../controllers/content.controller";

export async function contentRoutes(app: FastifyInstance) {
  app.get("/content", controller.getContent);
  app.get("/content/:id", controller.getContentId);
  app.post("/content", controller.postContent);
  app.patch("/content/:id", controller.patchContentId);
  app.delete("/content/:id", controller.deleteContentId);
  app.get("/content/counts", controller.getContentCounts);
}
