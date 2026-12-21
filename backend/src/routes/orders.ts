import type { FastifyInstance } from "fastify";

import * as controller from "../controllers/orders.controller";

export async function ordersRoutes(app: FastifyInstance) {
  app.get("/orders", controller.getOrders);
  app.get("/orders/open-count", controller.getOrdersOpenCount);
  app.get("/orders/:id", controller.getOrdersId);
  app.patch("/orders/:id/status", controller.patchOrdersIdStatus);
  app.patch("/orders/:id/refund", controller.patchOrdersIdRefund);
}
