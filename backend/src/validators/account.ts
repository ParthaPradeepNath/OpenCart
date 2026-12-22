import { z } from "zod";

import { WISHLIST_MAX_ITEMS } from "../constants/store";

export const wishlistItemSchema = z.object({
  productId: z.string().uuid("Pick a product to save"),
});

export const wishlistMergeSchema = z.object({
  productIds: z.array(z.string().uuid()).max(WISHLIST_MAX_ITEMS).default([]),
});
