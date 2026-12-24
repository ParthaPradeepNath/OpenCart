import type { FastifyInstance } from "fastify";

import * as controller from "../controllers/products.controller";

export async function productsRoutes(app: FastifyInstance) {
  app.get("/products", controller.getProducts);
  app.get("/products/:id", controller.getProductsId);
  app.get("/categories", controller.getCategories);
  app.post("/products", controller.postProducts);
  app.patch("/products/:id", controller.patchProductsId);
  app.post("/products/:id/archive", controller.postProductsIdArchive);
  app.post("/products/:id/image", controller.postProductsIdImage);
  app.delete("/products/:id/image", controller.deleteProductsIdImage);
}
