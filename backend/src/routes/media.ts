import type { FastifyInstance } from "fastify";

import * as controller from "../controllers/media.controller";

export async function mediaRoutes(app: FastifyInstance) {
  app.get("/media/files/*", controller.getMediaFile);
}
