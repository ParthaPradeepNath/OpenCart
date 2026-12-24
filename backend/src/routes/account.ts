import { Router } from "express";

import * as controller from "../controllers/account.controller";

export const accountRoutes = Router();
accountRoutes.get("/account", controller.getAccount);
accountRoutes.patch("/account", controller.patchAccount);
accountRoutes.post("/account/wishlist", controller.postAccountWishlist);
accountRoutes.delete(
  "/account/wishlist/:productId",
  controller.deleteAccountWishlistProductId
);
accountRoutes.post(
  "/account/wishlist/merge",
  controller.postAccountWishlistMerge
);
accountRoutes.get("/account/wishlist", controller.getAccountWishlist);
accountRoutes.get("/account/addresses", controller.getAccountAddresses);
accountRoutes.post("/account/addresses", controller.postAccountAddresses);
accountRoutes.patch(
  "/account/addresses/:id",
  controller.patchAccountAddressesId
);
accountRoutes.delete(
  "/account/addresses/:id",
  controller.deleteAccountAddressesId
);
accountRoutes.post("/account/reviews", controller.postAccountReviews);
