import { and, desc, eq, gte, sql } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { db } from "../db/client";
import { aiMessages, categories, customers, dailyMetrics, orderItems, orders, products, user } from "../db/schema";
import { AiUnavailableError, aiConfig, chat, readAds, scoreOrder, writeCopy } from "../lib/ai";
import { recordAudit } from "../lib/audit";
import { requireRole } from "../lib/guards";
import { buildDashboardSummary, resolveRange } from "./dashboard";
import { resolveWindow } from "./finances";

const HOUR = 60 * 60 * 1000;
const RATE_LIMIT = 20;
const DAILY_TOKEN_CAP = 200_000;

function rows<T>(result: unknown): T[] {
  if (Array.isArray(result)) return result as T[];
  const value = (result as { rows?: unknown[] }).rows;
  return Array.isArray(value) ? (value as T[]) : [];
}

async function guardLimits(userId: string, reply: import("fastify").FastifyReply) {
  const since = new Date(Date.now() - HOUR);
  const [hourly] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(aiMessages)
    .where(and(eq(aiMessages.userId, userId), gte(aiMessages.createdAt, since)));

  if ((hourly?.count ?? 0) >= RATE_LIMIT) {
    await reply.code(429).send({ error: { message: "You've hit the 20 questions per hour limit. Try again shortly." } });
    return false;
  }

  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const [daily] = await db
    .select({ tokens: sql<number>`coalesce(sum(${aiMessages.tokens}), 0)::int` })
    .from(aiMessages)
    .where(gte(aiMessages.createdAt, startOfDay));

  if ((daily?.tokens ?? 0) >= DAILY_TOKEN_CAP) {
    await reply.code(503).send({ error: { message: "The assistant hit its daily token budget. It resumes tomorrow." } });
    return false;
  }
  return true;
}

async function storeContext() {
  const range = resolveRange("30d");
  const sevenDaysAgo = new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 10);
  const [summary, counts, lowStock, recentOrders, last7] = await Promise.all([
    buildDashboardSummary(range),
    db
      .select({
        products: sql<number>`(select count(*) from products where status = 'active')::int`,
        customers: sql<number>`(select count(*) from customers)::int`,
        openOrders: sql<number>`(select count(*) from orders where status::text in ('pending_payment','paid'))::int`,
      })
      .from(sql`(select 1) as t`),
    db.select({ name: products.name, stock: products.stock }).from(products).where(sql`${products.stock} <= ${products.lowStockThreshold}`).limit(5),
    db
      .select({ orderNo: orders.orderNo, status: orders.status, totalCents: orders.totalCents, createdAt: orders.createdAt })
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
    profit: { totalCents: summary.profit.totalCents, deltaPct: summary.profit.deltaPct },
    repeatCustomerRate: summary.repeatCustomerRate,
    customersBySegment: summary.customers,
    topProducts: summary.bestSellers.map((item) => ({ name: item.name, id: item.productId, unitsSold: item.unitsSold, revenueCents: item.revenueCents })),
    busiestWeekday: summary.peakWeekday,
    counts: counts[0],
    lowStock,
    recentOrders,
  };
}

export async function aiRoutes(app: FastifyInstance) {
  app.get("/ai/status", async () => ({ configured: aiConfig.keyConfigured, model: aiConfig.model }));

  app.post("/ai/chat", async (request, reply) => {
    const input = z.object({ question: z.string().trim().min(3).max(500) }).safeParse(request.body);
    if (!input.success) return reply.code(422).send({ error: { message: "Ask a question in 3–500 characters" } });
    const userId = request.sessionUser?.id;
    if (!userId) return reply.code(401).send({ error: { message: "Not signed in" } });
    if (!(await guardLimits(userId, reply))) return;

    try {
      const data = await storeContext();
      const { result, tokens } = await chat(input.data.question, data);
      const [saved] = await db
        .insert(aiMessages)
        .values({ userId, kind: "chat", prompt: input.data.question, answer: result.answer, tokens })
        .returning({ id: aiMessages.id });

      return { ...result, messageId: saved?.id, window: data.window, tokens };
    } catch (error) {
      const message = error instanceof AiUnavailableError ? error.message : "The assistant is unavailable right now";
      request.log.warn({ err: error }, "ai chat failed");
      return reply.code(502).send({ error: { message } });
    }
  });

  app.post("/ai/seo", async (request, reply) => {
    if (!requireRole(request, reply, ["owner", "admin"])) return;
    const input = z
      .object({ productId: z.string().uuid(), tone: z.enum(["plain", "premium", "playful", "technical"]).default("plain"), keywords: z.array(z.string()).max(8).default([]) })
      .safeParse(request.body);
    if (!input.success) return reply.code(422).send({ error: { message: "Pick a product first" } });

    const found = await db
      .select({ product: products, category: categories.name })
      .from(products)
      .leftJoin(categories, eq(categories.id, products.categoryId))
      .where(eq(products.id, input.data.productId))
      .limit(1);
    const row = found[0];
    if (!row) return reply.code(404).send({ error: { message: "Product not found" } });

    try {
      const { result, tokens } = await writeCopy({
        name: row.product.name,
        category: row.category,
        description: row.product.description,
        tags: row.product.tags,
        priceCents: row.product.priceCents,
        tone: input.data.tone,
        keywords: input.data.keywords,
      });
      const userId = request.sessionUser?.id ?? "unknown";
      await db.insert(aiMessages).values({ userId, kind: "seo", prompt: `SEO for ${row.product.name}`, answer: JSON.stringify(result), tokens });
      return result;
    } catch (error) {
      request.log.warn({ err: error }, "ai seo failed");
      const message = error instanceof AiUnavailableError ? error.message : "Writing failed";
      return reply.code(502).send({ error: { message } });
    }
  });

  app.post("/ai/fraud", async (request, reply) => {
    if (!requireRole(request, reply, ["owner", "admin", "support"])) return;
    const input = z.object({ orderId: z.string().uuid() }).safeParse(request.body);
    if (!input.success) return reply.code(422).send({ error: { message: "Order id is required" } });

    const orderRows = await db.select().from(orders).where(eq(orders.id, input.data.orderId)).limit(1);
    const order = orderRows[0];
    if (!order) return reply.code(404).send({ error: { message: "Order not found" } });

    const itemRows = await db.select({ qty: orderItems.qty }).from(orderItems).where(eq(orderItems.orderId, order.id));
    const itemCount = itemRows.reduce((sum, item) => sum + item.qty, 0);

    let customerAgeDays = 0;
    let ordersBefore = 0;
    if (order.customerId) {
      const customerRow = await db.select().from(customers).where(eq(customers.id, order.customerId)).limit(1);
      const customer = customerRow[0];
      if (customer) {
        customerAgeDays = Math.max(0, Math.round((Date.now() - new Date(customer.createdAt).getTime()) / 86_400_000));
      }
      const [prior] = await db.select({ count: sql<number>`count(*)::int` }).from(orders).where(and(eq(orders.customerId, order.customerId), sql`${orders.id} <> ${order.id}`));
      ordersBefore = prior?.count ?? 0;
    }

    try {
      const { result, tokens } = await scoreOrder({
        orderNo: order.orderNo,
        amountCents: order.totalCents,
        itemCount,
        customerAgeDays,
        ordersBefore,
        paymentAttempts: order.paymentStatus === "failed" ? 2 : 1,
        countryMismatch: false,
        channel: order.channel,
      });

      if (result.action !== "release") {
        await db.update(orders).set({ fraudScore: result.score, fraudFlagged: true, updatedAt: new Date() }).where(eq(orders.id, order.id));
        await recordAudit(request, {
          action: "order.fraud_flag",
          entity: "order",
          entityId: order.id,
          summary: `Fraud score ${result.score} on ${order.orderNo} (${result.action})`,
          payload: { score: result.score, action: result.action, reasons: result.reasons },
        });
      }

      const userId = request.sessionUser?.id ?? "unknown";
      await db.insert(aiMessages).values({ userId, kind: "fraud", prompt: `Fraud score ${order.orderNo}`, answer: JSON.stringify(result), tokens });
      return { ...result, orderNo: order.orderNo, itemCount, customerAgeDays, ordersBefore };
    } catch (error) {
      const message = error instanceof AiUnavailableError ? error.message : "Scoring failed";
      return reply.code(502).send({ error: { message } });
    }
  });

  app.post("/ai/ads", async (request, reply) => {
    const input = z.object({ preset: z.enum(["7d", "30d", "90d", "12m"]).default("30d") }).safeParse(request.body ?? {});
    if (!input.success) return reply.code(422).send({ error: { message: "Invalid period" } });

    const window = resolveWindow(input.data.preset);
    const channels = rows<{ name: string; revenue: number; orders: number }>(
      await db.execute(sql`
        select channel as name, sum(total_cents)::int as revenue, count(*)::int as orders
        from orders
        where status::text in ('paid', 'shipped', 'delivered')
          and created_at >= ${`${window.from}T00:00:00Z`}
          and created_at < ${`${window.to}T23:59:59Z`}
        group by 1 order by revenue desc
      `),
    );

    try {
      const { result, tokens } = await readAds({ channels, totals: { from: window.from, to: window.to } });
      const userId = request.sessionUser?.id ?? "unknown";
      await db.insert(aiMessages).values({ userId, kind: "ads", prompt: `Ads advice ${window.from}–${window.to}`, answer: JSON.stringify(result), tokens });
      return { ...result, window };
    } catch (error) {
      const message = error instanceof AiUnavailableError ? error.message : "Couldn’t read the channel data";
      return reply.code(502).send({ error: { message } });
    }
  });

  app.post("/ai/feedback", async (request, reply) => {
    const input = z.object({ messageId: z.string().uuid(), feedback: z.enum(["up", "down"]) }).safeParse(request.body);
    if (!input.success) return reply.code(422).send({ error: { message: "Invalid feedback" } });
    await db.update(aiMessages).set({ feedback: input.data.feedback }).where(eq(aiMessages.id, input.data.messageId));
    return { ok: true };
  });

  app.get("/ai/history", async (request) => {
    const userId = request.sessionUser?.id;
    if (!userId) return { items: [] };
    const items = await db
      .select({ id: aiMessages.id, kind: aiMessages.kind, prompt: aiMessages.prompt, answer: aiMessages.answer, feedback: aiMessages.feedback, createdAt: aiMessages.createdAt })
      .from(aiMessages)
      .where(eq(aiMessages.userId, userId))
      .orderBy(desc(aiMessages.createdAt))
      .limit(30);
    return { items };
  });

  app.get("/ai/usage", async () => {
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);
    const [row] = await db
      .select({ messages: sql<number>`count(*)::int`, tokens: sql<number>`coalesce(sum(${aiMessages.tokens}), 0)::int` })
      .from(aiMessages)
      .where(gte(aiMessages.createdAt, startOfDay));
    return { ...row, cap: DAILY_TOKEN_CAP };
  });
}

export type { user };
