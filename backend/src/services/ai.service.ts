import { and, desc, eq, gte, sql } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { db } from "../db/client";
import {
  aiMessages,
  categories,
  customers,
  dailyMetrics,
  orderItems,
  orders,
  products,
  user,
} from "../db/schema";
import {
  aiConfig,
  AiUnavailableError,
  chat,
  readAds,
  scoreOrder,
  writeCopy,
} from "../lib/ai";
import { recordAudit } from "../lib/audit";
import { requireRole } from "../middleware/require-role";
import { buildDashboardSummary, resolveRange } from "./dashboard.service";
import { resolveWindow } from "./finances.service";

export const HOUR = 60 * 60 * 1000;
export const RATE_LIMIT = 20;
export const DAILY_TOKEN_CAP = 200_000;

export function rows<T>(result: unknown): T[] {
  if (Array.isArray(result)) return result as T[];
  const value = (result as { rows?: unknown[] }).rows;
  return Array.isArray(value) ? (value as T[]) : [];
}

export async function guardLimits(
  userId: string,
  reply: import("fastify").FastifyReply
) {
  const since = new Date(Date.now() - HOUR);
  const [hourly] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(aiMessages)
    .where(
      and(eq(aiMessages.userId, userId), gte(aiMessages.createdAt, since))
    );

  if ((hourly?.count ?? 0) >= RATE_LIMIT) {
    await reply.code(429).send({
      error: {
        message:
          "You've hit the 20 questions per hour limit. Try again shortly.",
      },
    });
    return false;
  }

  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const [daily] = await db
    .select({
      tokens: sql<number>`coalesce(sum(${aiMessages.tokens}), 0)::int`,
    })
    .from(aiMessages)
    .where(gte(aiMessages.createdAt, startOfDay));

  if ((daily?.tokens ?? 0) >= DAILY_TOKEN_CAP) {
    await reply.code(503).send({
      error: {
        message:
          "The assistant hit its daily token budget. It resumes tomorrow.",
      },
    });
    return false;
  }
  return true;
}

export async function storeContext() {
  const range = resolveRange("30d");
  const sevenDaysAgo = new Date(Date.now() - 7 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const [summary, counts, lowStock, recentOrders, last7] = await Promise.all([
    buildDashboardSummary(range),
    db
      .select({
        products: sql<number>`(select count(*) from products where status = 'active')::int`,
        customers: sql<number>`(select count(*) from customers)::int`,
        openOrders: sql<number>`(select count(*) from orders where status::text in ('pending_payment','paid'))::int`,
      })
      .from(sql`(select 1) as t`),
    db
      .select({ name: products.name, stock: products.stock })
      .from(products)
      .where(sql`${products.stock} <= ${products.lowStockThreshold}`)
      .limit(5),
    db
      .select({
        orderNo: orders.orderNo,
        status: orders.status,
        totalCents: orders.totalCents,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .orderBy(desc(orders.createdAt))
      .limit(8),
    db
      .select({
        orders: sql<number>`coalesce(sum(${dailyMetrics.orderCount}), 0)::int`,
        visitors: sql<number>`coalesce(sum(${dailyMetrics.visitors}), 0)::int`,
        revenueCents: sql<number>`coalesce(sum(${dailyMetrics.revenueCents}), 0)::int`,
        profitCents: sql<number>`coalesce(sum(${dailyMetrics.profitCents}), 0)::int`,
      })
      .from(dailyMetrics)
      .where(sql`${dailyMetrics.day} >= ${sevenDaysAgo}`),
  ]);

  return {
    window: { from: range.from, to: range.to },
    lastSevenDays: last7[0],
    kpis: summary.kpis,
    profit: {
      totalCents: summary.profit.totalCents,
      deltaPct: summary.profit.deltaPct,
    },
    repeatCustomerRate: summary.repeatCustomerRate,
    customersBySegment: summary.customers,
    topProducts: summary.bestSellers.map(
      (item: {
        productId: string;
        name: string;
        unitsSold: number;
        revenueCents: number;
      }) => ({
        name: item.name,
        id: item.productId,
        unitsSold: item.unitsSold,
        revenueCents: item.revenueCents,
      })
    ),
    busiestWeekday: summary.peakWeekday,
    counts: counts[0],
    lowStock,
    recentOrders,
  };
}
