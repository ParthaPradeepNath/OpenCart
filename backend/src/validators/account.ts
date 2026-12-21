import { z } from "zod";

import { WISHLIST_MAX_ITEMS } from "../constants/store";

export const profileUpdateSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name").max(120).optional(),
    phone: z
      .string()
      .trim()
      .max(30, "That phone number is too long")
      .optional(),
    emailOptIn: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "Nothing to update",
  });

export const wishlistItemSchema = z.object({
  productId: z.string().uuid("Pick a product to save"),
});

export const wishlistMergeSchema = z.object({
  productIds: z.array(z.string().uuid()).max(WISHLIST_MAX_ITEMS).default([]),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type WishlistMergeInput = z.infer<typeof wishlistMergeSchema>;
