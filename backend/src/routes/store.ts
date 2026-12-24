import { Router } from "express";

import * as controller from "../controllers/store.controller";

export const storeRoutes = Router();
storeRoutes.get("/store/catalog", controller.getStoreCatalog);
storeRoutes.get("/store/products/:slug", controller.getStoreProductsSlug);
storeRoutes.get(
  "/store/products/:slug/reviews",
  controller.getStoreProductReviews
);
storeRoutes.post(
  "/store/coupons/validate",
  controller.postStoreCouponsValidate
);
storeRoutes.post("/store/orders", controller.postStoreOrders);
storeRoutes.post(
  "/store/orders/:orderNo/pay",
  controller.postStoreOrdersOrderNoPay
);
storeRoutes.get("/store/orders/:orderNo", controller.getStoreOrdersOrderNo);
storeRoutes.get("/store/taxes", controller.getStoreTaxes);
storeRoutes.get("/store/pages", controller.getStorePages);
storeRoutes.get("/store/pages/:slug", controller.getStorePagesSlug);
storeRoutes.post("/store/newsletter", controller.postStoreNewsletter);
