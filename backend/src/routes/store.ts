import { createHmac, timingSafeEqual } from "node:crypto";
import { and, asc, desc, eq, gte, ilike, inArray, lte, or, sql } from "drizzle-orm";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { fromNodeHeaders } from "better-auth/node";
import {
  EXPRESS_SHIPPING_CENTS,
  PAYMENT_METHODS,
  checkoutSchema,
  formatCents,
  type CheckoutResult,
  type CouponCheck,
  type PaymentMethod,
  type ShippingMethod,
  type StoreCategory,
  type StoreOrderView,
  type StoreProduct,
} from "@opencart/shared";
import { auth } from "../auth";
import { db } from "../db/client";
import { categories, contentPages, customers, discounts, orderEvents, orderItems, orders, products } from "../db/schema";
import { env } from "../env";

const FREE_SHIPPING_FROM_CENTS = 149_900;
const FLAT_SHIPPING_CENTS = 9_900;

const productColumns = {
  id: products.id,
  sku: products.sku,
  name: products.name,
  slug: products.slug,
  description: products.description,
  priceCents: products.priceCents,
  compareAtCents: products.compareAtCents,
  stock: products.stock,
  rating: products.rating,
  tags: products.tags,
  imageUrl: products.imageUrl,
  categoryName: categories.name,
  categorySlug: categories.slug,
};

type ProductRow = {
  id: string;
  sku: string;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  compareAtCents: number | null;
  stock: number;
  rating: number;
  tags: string[];
  imageUrl: string | null;
  categoryName: string | null;
  categorySlug: string | null;
};

function toProduct(row: ProductRow): StoreProduct {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    slug: row.slug,
    description: row.description,
    priceCents: row.priceCents,
    compareAtCents: row.compareAtCents,
    stock: row.stock,
    rating: row.rating,
    tags: row.tags,
    imageUrl: row.imageUrl,
    category: row.categoryName && row.categorySlug ? { name: row.categoryName, slug: row.categorySlug } : null,
  };
}

function normalizeOrderNo(value: string) {
  return value.startsWith("#") ? value : `#${value}`;
}

function publicOrderNo(orderNo: string) {
  return orderNo.replace(/^#/, "");
}

function signOrderToken(orderNo: string) {
  return createHmac("sha256", env.BETTER_AUTH_SECRET).update(`storefront-order:${orderNo}`).digest("hex").slice(0, 32);
}

function matchesOrderToken(orderNo: string, token: string | undefined) {
  if (!token) return false;
  const expected = signOrderToken(orderNo);
  if (token.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}

function shippingFor(method: ShippingMethod, subtotalCents: number) {
  if (method === "express") return EXPRESS_SHIPPING_CENTS;
  return subtotalCents >= FREE_SHIPPING_FROM_CENTS ? 0 : FLAT_SHIPPING_CENTS;
}

async function nextOrderNo() {
  const result = await db.execute(sql`
    select coalesce(max(nullif(regexp_replace(order_no, '\\D', '', 'g'), '')::int), 10000) as max
    from orders
  `);
  const rows = (result as unknown as { rows?: { max: number | string }[] }).rows ?? (result as unknown as { max: number | string }[]);
  const value = Array.isArray(rows) ? rows[0]?.max : undefined;
  return `#${Number(value ?? 10000) + 1}`;
}

type CouponOutcome =
  | { valid: true; code: string; discountCents: number; freeShipping: boolean }
  | { valid: false; code: string; message: string };

async function evaluateCoupon(codeInput: string, subtotalCents: number): Promise<CouponOutcome> {
  const code = codeInput.trim().toUpperCase();
  const [discount] = await db.select().from(discounts).where(eq(discounts.code, code)).limit(1);
  const now = new Date();
  const invalid =
    !discount ||
    !discount.enabled ||
    discount.startsAt > now ||
    (discount.endsAt !== null && discount.endsAt < now) ||
    (discount.usageLimit !== null && discount.usedCount >= discount.usageLimit) ||
    subtotalCents < discount.minSpendCents;

  if (invalid || !discount) {
    return { valid: false, code, message: `Code ${code} can’t be used on this bag` };
  }

  if (discount.type === "percent") {
    return { valid: true, code, discountCents: Math.round((subtotalCents * discount.value) / 100), freeShipping: false };
  }
  if (discount.type === "fixed") {
    return { valid: true, code, discountCents: Math.min(discount.value, subtotalCents), freeShipping: false };
  }
  return { valid: true, code, discountCents: 0, freeShipping: true };
}

async function orderView(orderNo: string): Promise<StoreOrderView | null> {
  const [row] = await db
    .select({
      id: orders.id,
      orderNo: orders.orderNo,
      createdAt: orders.createdAt,
      status: orders.status,
      paymentStatus: orders.paymentStatus,
      subtotalCents: orders.subtotalCents,
      shippingCents: orders.shippingCents,
      totalCents: orders.totalCents,
      shippingAddress: orders.shippingAddress,
      carrier: orders.carrier,
      trackingNo: orders.trackingNo,
      paidAt: orders.paidAt,
      shippedAt: orders.shippedAt,
      deliveredAt: orders.deliveredAt,
      customerName: customers.name,
      customerEmail: customers.email,
    })
    .from(orders)
    .leftJoin(customers, eq(customers.id, orders.customerId))
    .where(eq(orders.orderNo, orderNo))
    .limit(1);

  if (!row) return null;

  const [items, events] = await Promise.all([
    db
      .select({ name: orderItems.name, sku: orderItems.sku, qty: orderItems.qty, unitPriceCents: orderItems.unitPriceCents })
      .from(orderItems)
      .where(eq(orderItems.orderId, row.id)),
    db
      .select({ type: orderEvents.type, message: orderEvents.message, payload: orderEvents.payload, createdAt: orderEvents.createdAt })
      .from(orderEvents)
      .where(eq(orderEvents.orderId, row.id))
      .orderBy(asc(orderEvents.createdAt)),
  ]);

  const paymentEvent = [...events].reverse().find((event) => event.type === "payment");
  const paymentPayload = (paymentEvent?.payload ?? null) as { method?: PaymentMethod } | null;
  const createdEvent = events.find((event) => event.type === "created");
  const createdPayload = (createdEvent?.payload ?? null) as { shippingMethod?: ShippingMethod } | null;

  return {
    orderNo: row.orderNo,
    createdAt: row.createdAt.toISOString(),
    status: row.status,
    paymentStatus: row.paymentStatus,
    paymentMethod: paymentPayload?.method ?? null,
    shippingMethod: createdPayload?.shippingMethod ?? (row.shippingCents >= EXPRESS_SHIPPING_CENTS ? "express" : "standard"),
    subtotalCents: row.subtotalCents,
    shippingCents: row.shippingCents,
    discountCents: Math.max(row.subtotalCents + row.shippingCents - row.totalCents, 0),
    totalCents: row.totalCents,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    shippingAddress: row.shippingAddress,
    carrier: row.carrier,
    trackingNo: row.trackingNo,
    paidAt: row.paidAt?.toISOString() ?? null,
    shippedAt: row.shippedAt?.toISOString() ?? null,
    deliveredAt: row.deliveredAt?.toISOString() ?? null,
    items,
    events: events.map((event) => ({ type: event.type, message: event.message, createdAt: event.createdAt.toISOString() })),
  };
}

async function viewableOrder(request: FastifyRequest, orderNo: string) {
  const view = await orderView(orderNo);
  if (!view) return null;

  const token = (request.query as { t?: string }).t;
  if (matchesOrderToken(orderNo, token)) return view;

  const session = await auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
  const email = session?.user?.email?.toLowerCase();
  if (email && view.customerEmail && email === view.customerEmail.toLowerCase()) return view;

  return null;
}

const recentCheckouts = new Map<string, { orderNo: string; token: string; expiresAt: number }>();

export async function storeRoutes(app: FastifyInstance) {
  app.get("/store/catalog", async (request) => {
    const query = request.query as {
      q?: string;
      category?: string;
      sort?: string;
      limit?: string;
      page?: string;
      minPriceCents?: string;
      maxPriceCents?: string;
      minRating?: string;
      inStock?: string;
      onSale?: string;
    };
    const perPage = Math.min(Math.max(Number(query.limit ?? 24) || 24, 1), 60);
    const page = Math.max(Number(query.page ?? 1) || 1, 1);
    const sort = query.sort ?? "featured";

    const filters = [eq(products.status, "active")];
    if (query.q) {
      const term = `%${query.q.trim()}%`;
      const match = or(ilike(products.name, term), ilike(products.description, term), ilike(products.sku, term));
      if (match) filters.push(match);
    }
    if (query.category) filters.push(eq(categories.slug, query.category));
    if (query.minPriceCents) filters.push(gte(products.priceCents, Number(query.minPriceCents)));
    if (query.maxPriceCents) filters.push(lte(products.priceCents, Number(query.maxPriceCents)));
    if (query.minRating) filters.push(gte(products.rating, Number(query.minRating)));
    if (query.inStock === "1") filters.push(sql`${products.stock} > 0`);
    if (query.onSale === "1") filters.push(sql`${products.compareAtCents} > ${products.priceCents}`);

    const where = and(...filters);
    const orderBy =
      sort === "price-asc"
        ? [asc(products.priceCents)]
        : sort === "price-desc"
          ? [desc(products.priceCents)]
          : sort === "newest"
            ? [desc(products.createdAt), desc(products.rating)]
            : sort === "best-selling"
              ? [sql`coalesce((select sum(oi.qty) from order_items oi where oi.product_id = ${products.id}), 0) desc`, desc(products.rating)]
              : [desc(products.rating), desc(products.createdAt)];

    const [rows, countRow, categoryRows, facetRow] = await Promise.all([
      db
        .select(productColumns)
        .from(products)
        .leftJoin(categories, eq(categories.id, products.categoryId))
        .where(where)
        .orderBy(...orderBy)
        .limit(perPage)
        .offset((page - 1) * perPage),
      db
        .select({ total: sql<number>`count(*)::int` })
        .from(products)
        .leftJoin(categories, eq(categories.id, products.categoryId))
        .where(where),
      db
        .select({
          id: categories.id,
          name: categories.name,
          slug: categories.slug,
          count: sql<number>`count(${products.id}) filter (where ${products.status} = 'active')::int`,
        })
        .from(categories)
        .leftJoin(products, eq(products.categoryId, categories.id))
        .groupBy(categories.id)
        .orderBy(asc(categories.name)),
      db
        .select({
          priceMinCents: sql<number>`coalesce(min(${products.priceCents}), 0)::int`,
          priceMaxCents: sql<number>`coalesce(max(${products.priceCents}), 0)::int`,
          onSaleCount: sql<number>`count(*) filter (where ${products.compareAtCents} > ${products.priceCents})::int`,
          inStockCount: sql<number>`count(*) filter (where ${products.stock} > 0)::int`,
          topRatedCount: sql<number>`count(*) filter (where ${products.rating} >= 4)::int`,
        })
        .from(products)
        .where(eq(products.status, "active")),
    ]);

    const total = Number(countRow[0]?.total ?? 0);
    const facets = facetRow[0];

    return {
      categories: categoryRows.map((row) => ({ ...row, count: Number(row.count) }) satisfies StoreCategory),
      products: rows.map(toProduct),
      total,
      page,
      perPage,
      hasMore: page * perPage < total,
      facets: {
        priceMinCents: Number(facets?.priceMinCents ?? 0),
        priceMaxCents: Number(facets?.priceMaxCents ?? 0),
        onSaleCount: Number(facets?.onSaleCount ?? 0),
        inStockCount: Number(facets?.inStockCount ?? 0),
        topRatedCount: Number(facets?.topRatedCount ?? 0),
      },
    };
  });

  app.get("/store/products/:slug", async (request, reply) => {
    const { slug } = request.params as { slug: string };
    const [row] = await db
      .select(productColumns)
      .from(products)
      .leftJoin(categories, eq(categories.id, products.categoryId))
      .where(and(eq(products.slug, slug), eq(products.status, "active")))
      .limit(1);
    if (!row) return reply.code(404).send({ error: { message: "Product not found" } });

    const relatedRows = row.categorySlug
      ? await db
          .select(productColumns)
          .from(products)
          .leftJoin(categories, eq(categories.id, products.categoryId))
          .where(and(eq(products.status, "active"), eq(categories.slug, row.categorySlug), sql`${products.id} <> ${row.id}`))
          .orderBy(desc(products.rating))
          .limit(4)
      : [];

    return { ...toProduct(row), related: relatedRows.map(toProduct) };
  });

  app.post("/store/coupons/validate", async (request, reply) => {
    const body = request.body as { code?: string; subtotalCents?: number } | undefined;
    const code = body?.code?.trim();
    const subtotalCents = Number(body?.subtotalCents ?? 0);
    if (!code) return reply.code(422).send({ error: { message: "Enter a discount code" } });
    if (!Number.isFinite(subtotalCents) || subtotalCents <= 0) {
      return reply.code(422).send({ error: { message: "Add something to your bag first" } });
    }

    const outcome = await evaluateCoupon(code, subtotalCents);
    const result: CouponCheck = outcome.valid
      ? {
          code: outcome.code,
          valid: true,
          message: outcome.freeShipping ? `Free shipping with ${outcome.code}` : `${outcome.code} applied`,
          discountCents: outcome.discountCents,
          freeShipping: outcome.freeShipping,
        }
      : { code: outcome.code, valid: false, message: outcome.message, discountCents: 0, freeShipping: false };

    return result;
  });

  app.post("/store/orders", async (request, reply) => {
    const parsed = checkoutSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(422).send({ error: { message: parsed.error.issues[0]?.message ?? "Check the checkout details" } });
    }
    const input = parsed.data;

    if (input.idempotencyKey) {
      const cached = recentCheckouts.get(input.idempotencyKey);
      if (cached && cached.expiresAt > Date.now()) {
        const existing = await orderView(cached.orderNo);
        if (existing) {
          return reply.code(201).send({
            orderNo: publicOrderNo(existing.orderNo),
            token: cached.token,
            status: existing.status,
            paymentMethod: input.paymentMethod,
            shippingMethod: existing.shippingMethod,
            totalCents: existing.totalCents,
            subtotalCents: existing.subtotalCents,
            shippingCents: existing.shippingCents,
            discountCents: existing.discountCents,
            itemCount: existing.items.reduce((sum, item) => sum + item.qty, 0),
            discountCode: null,
          } satisfies CheckoutResult);
        }
      }
    }

    const ids = [...new Set(input.items.map((item) => item.productId))];

    const rows = await db
      .select({
        id: products.id,
        name: products.name,
        sku: products.sku,
        priceCents: products.priceCents,
        costCents: products.costCents,
        stock: products.stock,
      })
      .from(products)
      .where(and(inArray(products.id, ids), eq(products.status, "active")));
    if (rows.length === 0) return reply.code(422).send({ error: { message: "Those products are no longer available" } });

    const byId = new Map(rows.map((row) => [row.id, row]));
    const lines = input.items
      .map((item) => {
        const product = byId.get(item.productId);
        return product ? { product, qty: item.qty } : null;
      })
      .filter((line): line is { product: (typeof rows)[number]; qty: number } => line !== null);
    if (lines.length !== input.items.length) {
      return reply.code(422).send({ error: { message: "One of those products is no longer available" } });
    }

    const soldOut = lines.find((line) => line.product.stock < line.qty);
    if (soldOut) {
      return reply.code(409).send({ error: { message: `${soldOut.product.name} only has ${soldOut.product.stock} left` } });
    }

    const subtotalCents = lines.reduce((sum, line) => sum + line.product.priceCents * line.qty, 0);
    let shippingCents = shippingFor(input.shippingMethod, subtotalCents);
    let discountCents = 0;
    let appliedCode: string | null = null;

    if (input.discountCode) {
      const outcome = await evaluateCoupon(input.discountCode, subtotalCents);
      if (!outcome.valid) return reply.code(422).send({ error: { message: outcome.message } });
      appliedCode = outcome.code;
      discountCents = outcome.discountCents;
      if (outcome.freeShipping) shippingCents = 0;
    }

    const totalCents = Math.max(subtotalCents - discountCents, 0) + shippingCents;

    const email = input.customer.email.trim().toLowerCase();
    const [existingCustomer] = await db.select().from(customers).where(eq(customers.email, email)).limit(1);
    let customerId = existingCustomer?.id ?? null;
    if (!customerId) {
      const [created] = await db
        .insert(customers)
        .values({ name: input.customer.name.trim(), email, phone: input.customer.phone ?? null, segment: "retailer", tags: ["online-store"] })
        .returning({ id: customers.id });
      customerId = created?.id ?? null;
    }

    const orderNo = await nextOrderNo();
    const notes = [
      input.giftNote ? `Gift note: ${input.giftNote}` : null,
      appliedCode ? `Discount ${appliedCode} applied` : null,
    ]
      .filter(Boolean)
      .join(" · ");

    const result = await db.transaction(async (tx) => {
      for (const line of lines) {
        const updated = await tx
          .update(products)
          .set({ stock: sql`${products.stock} - ${line.qty}`, updatedAt: new Date() })
          .where(and(eq(products.id, line.product.id), gte(products.stock, line.qty)))
          .returning({ id: products.id });
        if (updated.length === 0) throw new Error(`${line.product.name} just sold out`);
      }

      const [order] = await tx
        .insert(orders)
        .values({
          orderNo,
          customerId,
          status: "pending_payment",
          paymentStatus: "pending",
          channel: "online_store",
          subtotalCents,
          shippingCents,
          taxCents: 0,
          totalCents,
          shippingAddress: { ...input.address, country: input.address.country || "India" },
          notes: notes || null,
          fraudScore: input.paymentMethod === "cod" ? 35 : 5,
        })
        .returning({ id: orders.id, orderNo: orders.orderNo });

      if (!order) throw new Error("Could not place the order");

      await tx.insert(orderItems).values(
        lines.map((line) => ({
          orderId: order.id,
          productId: line.product.id,
          name: line.product.name,
          sku: line.product.sku,
          qty: line.qty,
          unitPriceCents: line.product.priceCents,
          unitCostCents: line.product.costCents ?? 0,
        })),
      );

      await tx.insert(orderEvents).values({
        orderId: order.id,
        type: "created",
        message: `Order placed on the storefront by ${input.customer.name.trim()}`,
        payload: {
          discountCode: appliedCode,
          discountCents,
          shippingMethod: input.shippingMethod,
          paymentMethod: input.paymentMethod,
          giftNote: input.giftNote ?? null,
        },
      });

      if (appliedCode) {
        await tx.update(discounts).set({ usedCount: sql`${discounts.usedCount} + 1` }).where(eq(discounts.code, appliedCode));
      }

      return order;
    });

    const token = signOrderToken(result.orderNo);
    if (input.idempotencyKey) {
      recentCheckouts.set(input.idempotencyKey, { orderNo: result.orderNo, token, expiresAt: Date.now() + 10 * 60 * 1000 });
    }

    const response: CheckoutResult = {
      orderNo: publicOrderNo(result.orderNo),
      token,
      status: "pending_payment",
      paymentMethod: input.paymentMethod,
      shippingMethod: input.shippingMethod,
      totalCents,
      subtotalCents,
      shippingCents,
      discountCents,
      itemCount: lines.reduce((sum, line) => sum + line.qty, 0),
      discountCode: appliedCode,
    };
    return reply.code(201).send(response);
  });

  app.post("/store/orders/:orderNo/pay", async (request, reply) => {
    const orderNo = normalizeOrderNo((request.params as { orderNo: string }).orderNo);
    const body = request.body as { method?: string; token?: string } | undefined;
    const method = PAYMENT_METHODS.includes(body?.method as PaymentMethod) ? (body?.method as PaymentMethod) : null;
    if (!method) return reply.code(422).send({ error: { message: "Choose how you want to pay" } });

    const [order] = await db
      .select({ id: orders.id, status: orders.status, totalCents: orders.totalCents })
      .from(orders)
      .where(eq(orders.orderNo, orderNo))
      .limit(1);
    if (!order) return reply.code(404).send({ error: { message: "Order not found" } });

    if (!matchesOrderToken(orderNo, body?.token) && !(await viewableOrder(request, orderNo))) {
      return reply.code(403).send({ error: { message: "That payment link has expired" } });
    }
    if (order.status === "cancelled" || order.status === "refunded") {
      return reply.code(409).send({ error: { message: "This order can no longer be paid" } });
    }
    if (order.status !== "pending_payment") {
      return orderView(orderNo);
    }

    await db.transaction(async (tx) => {
      if (method === "cod") {
        await tx
          .update(orders)
          .set({ status: "paid", paymentStatus: "pending", updatedAt: new Date() })
          .where(eq(orders.id, order.id));
        await tx.insert(orderEvents).values({
          orderId: order.id,
          type: "payment",
          message: `Cash on delivery selected · collect ${formatCents(order.totalCents)} at the door`,
          payload: { method: "cod", gateway: "mock", outcome: "cod_confirmed" },
        });
        return;
      }

      await tx
        .update(orders)
        .set({ status: "paid", paymentStatus: "paid", paidAt: new Date(), updatedAt: new Date() })
        .where(eq(orders.id, order.id));
      await tx.insert(orderEvents).values({
        orderId: order.id,
        type: "payment",
        message: `${formatCents(order.totalCents)} received via ${method === "upi" ? "UPI" : "card"} · mock gateway`,
        payload: { method, gateway: "mock", outcome: "captured" },
      });
    });

    return orderView(orderNo);
  });

  app.get("/store/orders/:orderNo", async (request, reply) => {
    const orderNo = normalizeOrderNo((request.params as { orderNo: string }).orderNo);
    const view = await viewableOrder(request, orderNo);
    if (!view) return reply.code(404).send({ error: { message: "Order not found" } });
    return view;
  });

  app.get("/store/pages", async () => {
    const rows = await db
      .select({ title: contentPages.title, slug: contentPages.slug })
      .from(contentPages)
      .where(eq(contentPages.status, "published"))
      .orderBy(asc(contentPages.title));
    return { pages: rows };
  });

  app.get("/store/pages/:slug", async (request, reply) => {
    const { slug } = request.params as { slug: string };
    const [page] = await db
      .select({
        title: contentPages.title,
        slug: contentPages.slug,
        excerpt: contentPages.excerpt,
        body: contentPages.body,
        updatedAt: contentPages.updatedAt,
      })
      .from(contentPages)
      .where(and(eq(contentPages.slug, slug), eq(contentPages.status, "published")))
      .limit(1);
    if (!page) return reply.code(404).send({ error: { message: "Page not found" } });
    return { ...page, updatedAt: page.updatedAt.toISOString() };
  });

  app.post("/store/newsletter", async (request, reply) => {
    const body = request.body as { email?: string } | undefined;
    const email = body?.email?.trim().toLowerCase() ?? "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return reply.code(422).send({ error: { message: "Enter a valid email" } });
    }
    newsletterSignups.set(email, new Date().toISOString());
    return { ok: true, email };
  });
}

const newsletterSignups = new Map<string, string>();

export const storeShipping = {
  freeFromCents: FREE_SHIPPING_FROM_CENTS,
  flatCents: FLAT_SHIPPING_CENTS,
  expressCents: EXPRESS_SHIPPING_CENTS,
};
