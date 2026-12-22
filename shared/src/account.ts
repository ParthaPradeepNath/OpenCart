import { z } from "zod";

export const addressInputSchema = z.object({
  label: z.string().trim().min(1, "Name this address").max(40).default("Home"),
  line1: z.string().trim().min(4, "Enter the street address").max(160),
  line2: z.string().trim().max(160).optional(),
  city: z.string().trim().min(2, "Enter the city").max(80),
  region: z.string().trim().min(2, "Enter the state").max(80),
  postalCode: z.string().trim().min(4, "Enter the PIN code").max(12),
  country: z.string().trim().min(2).max(80).default("India"),
  isDefault: z.boolean().default(false),
});

export type AddressInput = z.infer<typeof addressInputSchema>;

export type SavedAddress = {
  id: string;
  label: string;
  line1: string;
  line2: string | null;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
  createdAt: string;
};

export const reviewInputSchema = z.object({
  productId: z.string().uuid("Pick a product"),
  rating: z.number().int().min(1, "Choose a rating").max(5),
  title: z.string().trim().max(120).default(""),
  body: z.string().trim().max(2_000).default(""),
});

export type ReviewInput = z.infer<typeof reviewInputSchema>;

export type ProductReview = {
  id: string;
  rating: number;
  title: string;
  body: string;
  author: string;
  verified: boolean;
  createdAt: string;
};

export type ProductReviews = {
  summary: {
    average: number;
    count: number;
    breakdown: { rating: number; count: number }[];
  };
  items: ProductReview[];
};
