import { Router } from "express";

import * as controller from "../controllers/discounts.controller";

export const discountsRoutes = Router();
discountsRoutes.get("/discounts", controller.getDiscounts);
discountsRoutes.post("/discounts", controller.postDiscounts);
discountsRoutes.patch("/discounts/:id", controller.patchDiscountsId);
discountsRoutes.delete("/discounts/:id", controller.deleteDiscountsId);
discountsRoutes.get("/discounts/summary", controller.getDiscountsSummary);
discountsRoutes.get("/discounts/available", controller.getDiscountsAvailable);
