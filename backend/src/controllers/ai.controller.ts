import { and, desc, eq, gte, sql } from "drizzle-orm";
import type { Request, Response } from "express";
import { z } from "zod";

import { db } from "../db/client";
import {
  aiMessages,
  categories,
  customers,
  orderItems,
  orders,
  products,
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
import { logger } from "../lib/logger";
import { requireRole } from "../middleware/require-role";
import {
  DAILY_TOKEN_CAP,
  guardLimits,
  storeContext,
} from "../services/ai.service";
import { resolveWindow } from "../services/finances.service";
import { rows } from "../utils/sql";

export async function getAiStatus(request: Request, response: Response) {
  response.json({ configured: aiConfig.keyConfigured, model: aiConfig.model });
  return;
}

export async function postAiChat(request: Request, response: Response) {
  const input = z
    .object({ question: z.string().trim().min(3).max(500) })
    .safeParse(request.body);
  if (!input.success) {
    response
      .status(422)
      .json({ error: { message: "Ask a question in 3–500 characters" } });
    return;
  }
  const userId = request.sessionUser?.id;
  if (!userId) {
    response.status(401).json({ error: { message: "Not signed in" } });
    return;
  }
  if (!(await guardLimits(userId, response))) return;

  try {
    const data = await storeContext();
    const { result, tokens } = await chat(input.data.question, data);
    const [saved] = await db
      .insert(aiMessages)
      .values({
        userId,
        kind: "chat",
        prompt: input.data.question,
        answer: result.answer,
        tokens,
      })
      .returning({ id: aiMessages.id });

    response.json({
      ...result,
      messageId: saved?.id,
      window: data.window,
      tokens,
    });
  } catch (error) {
    const message =
      error instanceof AiUnavailableError
        ? error.message
        : "The assistant is unavailable right now";
    logger.warn({ err: error }, "ai chat failed");
    response.status(502).json({ error: { message } });
    return;
  }
}

export async function postAiSeo(request: Request, response: Response) {
  if (!requireRole(request, response, ["owner", "admin"])) return;
  const input = z
    .object({
      productId: z.string().uuid(),
      tone: z
        .enum(["plain", "premium", "playful", "technical"])
        .default("plain"),
      keywords: z.array(z.string()).max(8).default([]),
    })
    .safeParse(request.body);
  if (!input.success) {
    response.status(422).json({ error: { message: "Pick a product first" } });
    return;
  }

  const found = await db
    .select({ product: products, category: categories.name })
    .from(products)
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .where(eq(products.id, input.data.productId))
    .limit(1);
  const row = found[0];
  if (!row) {
    response.status(404).json({ error: { message: "Product not found" } });
    return;
  }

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
    await db.insert(aiMessages).values({
      userId,
      kind: "seo",
      prompt: `SEO for ${row.product.name}`,
      answer: JSON.stringify(result),
      tokens,
    });
    response.json(result);
  } catch (error) {
    logger.warn({ err: error }, "ai seo failed");
    const message =
      error instanceof AiUnavailableError ? error.message : "Writing failed";
    response.status(502).json({ error: { message } });
    return;
  }
}

export async function postAiFraud(request: Request, response: Response) {
  if (!requireRole(request, response, ["owner", "admin", "support"])) return;
  const input = z
    .object({ orderId: z.string().uuid() })
    .safeParse(request.body);
  if (!input.success) {
    response.status(422).json({ error: { message: "Order id is required" } });
    return;
  }

  const orderRows = await db
    .select()
    .from(orders)
    .where(eq(orders.id, input.data.orderId))
    .limit(1);
  const order = orderRows[0];
  if (!order) {
    response.status(404).json({ error: { message: "Order not found" } });
    return;
  }

  const itemRows = await db
    .select({ qty: orderItems.qty })
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));
  const itemCount = itemRows.reduce((sum, item) => sum + item.qty, 0);

  let customerAgeDays = 0;
  let ordersBefore = 0;
  if (order.customerId) {
    const customerRow = await db
      .select()
      .from(customers)
      .where(eq(customers.id, order.customerId))
      .limit(1);
    const customer = customerRow[0];
    if (customer) {
      customerAgeDays = Math.max(
        0,
        Math.round(
          (Date.now() - new Date(customer.createdAt).getTime()) / 86_400_000
        )
      );
    }
    const [prior] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(orders)
      .where(
        and(
          eq(orders.customerId, order.customerId),
          sql`${orders.id} <> ${order.id}`
        )
      );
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
      await db
        .update(orders)
        .set({
          fraudScore: result.score,
          fraudFlagged: true,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, order.id));
      await recordAudit(request, {
        action: "order.fraud_flag",
        entity: "order",
        entityId: order.id,
        summary: `Fraud score ${result.score} on ${order.orderNo} (${result.action})`,
        payload: {
          score: result.score,
          action: result.action,
          reasons: result.reasons,
        },
      });
    }

    const userId = request.sessionUser?.id ?? "unknown";
    await db.insert(aiMessages).values({
      userId,
      kind: "fraud",
      prompt: `Fraud score ${order.orderNo}`,
      answer: JSON.stringify(result),
      tokens,
    });
    response.json({
      ...result,
      orderNo: order.orderNo,
      itemCount,
      customerAgeDays,
      ordersBefore,
    });
  } catch (error) {
    const message =
      error instanceof AiUnavailableError ? error.message : "Scoring failed";
    response.status(502).json({ error: { message } });
    return;
  }
}

export async function postAiAds(request: Request, response: Response) {
  const input = z
    .object({ preset: z.enum(["7d", "30d", "90d", "12m"]).default("30d") })
    .safeParse(request.body ?? {});
  if (!input.success) {
    response.status(422).json({ error: { message: "Invalid period" } });
    return;
  }

  const window = resolveWindow(input.data.preset);
  const channels = rows<{ name: string; revenue: number; orders: number }>(
    await db.execute(sql`
          select channel as name, sum(total_cents)::int as revenue, count(*)::int as orders
          from orders
          where status::text in ('paid', 'shipped', 'delivered')
            and created_at >= ${`${window.from}T00:00:00Z`}
            and created_at < ${`${window.to}T23:59:59Z`}
          group by 1 order by revenue desc
        `)
  );

  try {
    const { result, tokens } = await readAds({
      channels,
      totals: { from: window.from, to: window.to },
    });
    const userId = request.sessionUser?.id ?? "unknown";
    await db.insert(aiMessages).values({
      userId,
      kind: "ads",
      prompt: `Ads advice ${window.from}–${window.to}`,
      answer: JSON.stringify(result),
      tokens,
    });
    response.json({ ...result, window });
  } catch (error) {
    const message =
      error instanceof AiUnavailableError
        ? error.message
        : "Couldn’t read the channel data";
    response.status(502).json({ error: { message } });
    return;
  }
}

export async function postAiFeedback(request: Request, response: Response) {
  const input = z
    .object({ messageId: z.string().uuid(), feedback: z.enum(["up", "down"]) })
    .safeParse(request.body);
  if (!input.success) {
    response.status(422).json({ error: { message: "Invalid feedback" } });
    return;
  }
  await db
    .update(aiMessages)
    .set({ feedback: input.data.feedback })
    .where(eq(aiMessages.id, input.data.messageId));
  response.json({ ok: true });
  return;
}

export async function getAiHistory(request: Request, response: Response) {
  const userId = request.sessionUser?.id;
  if (!userId) return response.json({ items: [] });
  const items = await db
    .select({
      id: aiMessages.id,
      kind: aiMessages.kind,
      prompt: aiMessages.prompt,
      answer: aiMessages.answer,
      feedback: aiMessages.feedback,
      createdAt: aiMessages.createdAt,
    })
    .from(aiMessages)
    .where(eq(aiMessages.userId, userId))
    .orderBy(desc(aiMessages.createdAt))
    .limit(30);
  response.json({ items });
  return;
}

export async function getAiUsage(_request: Request, response: Response) {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const [row] = await db
    .select({
      messages: sql<number>`count(*)::int`,
      tokens: sql<number>`coalesce(sum(${aiMessages.tokens}), 0)::int`,
    })
    .from(aiMessages)
    .where(gte(aiMessages.createdAt, startOfDay));
  response.json({ ...row, cap: DAILY_TOKEN_CAP });
  return;
}
