import { ORDER_STATUSES } from "@opencart/shared";
import { z } from "zod";

export const statusUpdateSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  carrier: z.string().trim().max(80).optional(),
  trackingNo: z.string().trim().max(80).optional(),
  note: z.string().trim().max(500).optional(),
});

export const refundSchema = z.object({
  amountCents: z.number().int().min(0),
  reason: z.string().trim().min(3, "Give a short reason").max(500),
});
