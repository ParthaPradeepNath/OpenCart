import { Router } from "express";

import * as controller from "../controllers/orders.controller";

export const ordersRoutes = Router();
ordersRoutes.get("/orders", controller.getOrders);
ordersRoutes.get("/orders/open-count", controller.getOrdersOpenCount);
ordersRoutes.get("/orders/:id", controller.getOrdersId);
ordersRoutes.patch("/orders/:id/status", controller.patchOrdersIdStatus);
ordersRoutes.patch("/orders/:id/refund", controller.patchOrdersIdRefund);
ordersRoutes.post("/orders/:id/collect-cash", controller.postOrdersIdCollectCash);
