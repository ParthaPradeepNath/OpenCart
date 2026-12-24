import { Router } from "express";

import * as controller from "../controllers/products.controller";

export const productsRoutes = Router();
productsRoutes.get("/products", controller.getProducts);
productsRoutes.get("/products/:id", controller.getProductsId);
productsRoutes.get("/categories", controller.getCategories);
productsRoutes.post("/products", controller.postProducts);
productsRoutes.patch("/products/:id", controller.patchProductsId);
productsRoutes.post("/products/:id/archive", controller.postProductsIdArchive);
productsRoutes.post("/products/:id/image", controller.postProductsIdImage);
productsRoutes.delete("/products/:id/image", controller.deleteProductsIdImage);
