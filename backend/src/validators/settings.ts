import { z } from "zod";

export const storeSchema = z.object({}).passthrough();

export const notificationsSchema = z.object({}).passthrough();

export const taxesSchema = z.array(
  z.object({ region: z.string().min(1), rate: z.number().min(0).max(100) })
);
