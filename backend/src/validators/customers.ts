import { CUSTOMER_SEGMENTS } from "@opencart/shared";
import { z } from "zod";

export const updateSchema = z.object({
  segment: z.enum(CUSTOMER_SEGMENTS).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  notes: z.string().max(2000).nullable().optional(),
  emailOptIn: z.boolean().optional(),
});
