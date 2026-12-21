import type { FastifyInstance } from "fastify";

import * as controller from "../controllers/discounts.controller";

export async function discountsRoutes(app: FastifyInstance) {
  app.get("/discounts", controller.getDiscounts);
  app.post("/discounts", controller.postDiscounts);
  app.patch("/discounts/:id", controller.patchDiscountsId);
  app.delete("/discounts/:id", controller.deleteDiscountsId);
  app.get("/discounts/summary", controller.getDiscountsSummary);
  app.get("/discounts/available", controller.getDiscountsAvailable);
}
