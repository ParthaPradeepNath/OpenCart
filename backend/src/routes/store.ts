import type { FastifyInstance } from "fastify";

import * as controller from "../controllers/store.controller";

export async function storeRoutes(app: FastifyInstance) {
  app.get("/store/catalog", controller.getStoreCatalog);
  app.get("/store/products/:slug", controller.getStoreProductsSlug);
  app.get("/store/products/:slug/reviews", controller.getStoreProductReviews);
  app.post("/store/coupons/validate", controller.postStoreCouponsValidate);
  app.post("/store/orders", controller.postStoreOrders);
  app.post("/store/orders/:orderNo/pay", controller.postStoreOrdersOrderNoPay);
  app.get("/store/orders/:orderNo", controller.getStoreOrdersOrderNo);
  app.get("/store/taxes", controller.getStoreTaxes);
  app.get("/store/pages", controller.getStorePages);
  app.get("/store/pages/:slug", controller.getStorePagesSlug);
  app.post("/store/newsletter", controller.postStoreNewsletter);
}
