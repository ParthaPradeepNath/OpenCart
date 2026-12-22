import type { FastifyInstance } from "fastify";

import * as controller from "../controllers/account.controller";

export async function accountRoutes(app: FastifyInstance) {
  app.get("/account", controller.getAccount);
  app.patch("/account", controller.patchAccount);
  app.post("/account/wishlist", controller.postAccountWishlist);
  app.delete(
    "/account/wishlist/:productId",
    controller.deleteAccountWishlistProductId
  );
  app.post("/account/wishlist/merge", controller.postAccountWishlistMerge);
  app.get("/account/wishlist", controller.getAccountWishlist);
  app.get("/account/addresses", controller.getAccountAddresses);
  app.post("/account/addresses", controller.postAccountAddresses);
  app.patch("/account/addresses/:id", controller.patchAccountAddressesId);
  app.delete("/account/addresses/:id", controller.deleteAccountAddressesId);
  app.post("/account/reviews", controller.postAccountReviews);
}
