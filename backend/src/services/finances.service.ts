import { pageOf, paginationSchema } from "@opencart/shared";
import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import type { FastifyInstance } from "fastify";

import { db } from "../db/client";
import {
  categories,
  customers,
  invoices,
  orderItems,
  orders,
  products,
  transactions,
} from "../db/schema";

export const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

export function resolveWindow(preset = "30d", from?: string, to?: string) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const end = to && ISO_DAY.test(to) ? to : today.toISOString().slice(0, 10);
  let start: string;
  if (from && ISO_DAY.test(from)) {
    start = from;
  } else {
    const span =
      preset === "7d" ? 7 : preset === "90d" ? 90 : preset === "12m" ? 365 : 30;
    const date = new Date(`${end}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - (span - 1));
    start = date.toISOString().slice(0, 10);
  }
  const days =
    Math.round(
      (Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) /
        86_400_000
    ) + 1;
  const prevEnd = new Date(Date.parse(`${start}T00:00:00Z`) - 86_400_000)
    .toISOString()
    .slice(0, 10);
  const prevStart = new Date(
    Date.parse(`${prevEnd}T00:00:00Z`) - (days - 1) * 86_400_000
  )
    .toISOString()
    .slice(0, 10);
  return {
    from: start,
    to: end,
    days,
    previous: { from: prevStart, to: prevEnd },
  };
}

export const paidStatus = sql`${orders.status}::text in ('paid', 'shipped', 'delivered')`;
