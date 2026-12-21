import { and, asc, desc, eq, gte, ilike, inArray, or, sql } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { checkoutSchema, type CheckoutResult, type StoreCategory, type StoreProduct } from "@opencart/shared";
import { db } from "../db/client";
import { categories, customers, discounts, orderEvents, orderItems, orders, products } from "../db/schema";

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
  categoryName: categories.name,
  categorySlug: categories.slug,
};

function toProduct(row: {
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
  categoryName: string | null;
  categorySlug: string | null;
}): StoreProduct {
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
    category: row.categoryName && row.categorySlug ? { name: row.categoryName, slug: row.categorySlug } : null,
  };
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

export async function storeRoutes(app: FastifyInstance) {
  app.get("/store/catalog", async (request) => {
    const query = request.query as { q?: string; category?: string; sort?: string; limit?: string };
    const limit = Math.min(Math.max(Number(query.limit ?? 24) || 24, 1), 60);
    const sort = query.sort ?? "featured";

    const filters = [eq(products.status, "active")];
    if (query.q) {
      const term = `%${query.q.trim()}%`;
      const match = or(ilike(products.name, term), ilike(products.description, term), ilike(products.sku, term));
      if (match) filters.push(match);
    }
    if (query.category) filters.push(eq(categories.slug, query.category));

    const where = and(...filters);
    const orderBy =
      sort === "price-asc"
        ? [asc(products.priceCents)]
        : sort === "price-desc"
          ? [desc(products.priceCents)]
          : sort === "rating"
            ? [desc(products.rating), desc(products.createdAt)]
            : [desc(products.rating), desc(products.createdAt)];

    const [rows, countRow, categoryRows] = await Promise.all([
      db
        .select(productColumns)
        .from(products)
        .leftJoin(categories, eq(categories.id, products.categoryId))
        .where(where)
        .orderBy(...orderBy)
        .limit(limit),
      db.select({ total: sql<number>`count(*)::int` }).from(products).leftJoin(categories, eq(categories.id, products.categoryId)).where(where),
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
    ]);

    const catalogue: { categories: StoreCategory[]; products: StoreProduct[]; total: number } = {
      categories: categoryRows.map((row) => ({ ...row, count: Number(row.count) })),
      products: rows.map(toProduct),
      total: Number(countRow[0]?.total ?? 0),
    };
    return catalogue;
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

  app.post("/store/orders", async (request, reply) => {
    const parsed = checkoutSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(422).send({ error: { message: parsed.error.issues[0]?.message ?? "Check the checkout details" } });
    }
    const input = parsed.data;
    const ids = [...new Set(input.items.map((item) => item.productId))];

    const rows = await db
      .select({ id: products.id, name: products.name, sku: products.sku, priceCents: products.priceCents, costCents: products.costCents, stock: products.stock })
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
    if (lines.length !== input.items.length) return reply.code(422).send({ error: { message: "One of those products is no longer available" } });

    const soldOut = lines.find((line) => line.product.stock < line.qty);
    if (soldOut) return reply.code(409).send({ error: { message: `${soldOut.product.name} only has ${soldOut.product.stock} left` } });

    const subtotalCents = lines.reduce((sum, line) => sum + line.product.priceCents * line.qty, 0);
    let shippingCents = subtotalCents >= FREE_SHIPPING_FROM_CENTS ? 0 : FLAT_SHIPPING_CENTS;
    let discountCents = 0;
    let appliedCode: string | null = null;

    if (input.discountCode) {
      const code = input.discountCode.trim().toUpperCase();
      const [discount] = await db.select().from(discounts).where(eq(discounts.code, code)).limit(1);
      const now = new Date();
      const invalid =
        !discount ||
        !discount.enabled ||
        discount.startsAt > now ||
        (discount.endsAt !== null && discount.endsAt < now) ||
        (discount.usageLimit !== null && discount.usedCount >= discount.usageLimit) ||
        subtotalCents < discount.minSpendCents;
      if (invalid) return reply.code(422).send({ error: { message: `Code ${code} can’t be used on this order` } });

      appliedCode = code;
      if (discount.type === "percent") discountCents = Math.round((subtotalCents * discount.value) / 100);
      else if (discount.type === "fixed") discountCents = Math.min(discount.value, subtotalCents);
      else shippingCents = 0;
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
          notes: [input.notes, appliedCode ? `Discount ${appliedCode} applied` : null].filter(Boolean).join(" · ") || null,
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
        payload: appliedCode ? { discountCode: appliedCode, discountCents } : null,
      });

      if (appliedCode) {
        await tx.update(discounts).set({ usedCount: sql`${discounts.usedCount} + 1` }).where(eq(discounts.code, appliedCode));
      }

      return order;
    });

    const response: CheckoutResult = {
      orderNo: result.orderNo,
      totalCents,
      subtotalCents,
      shippingCents,
      discountCents,
      itemCount: lines.reduce((sum, line) => sum + line.qty, 0),
      discountCode: appliedCode,
    };
    return reply.code(201).send(response);
  });

  app.get("/store/orders/:orderNo", async (request, reply) => {
    const { orderNo } = request.params as { orderNo: string };
    const [order] = await db
      .select({
        orderNo: orders.orderNo,
        createdAt: orders.createdAt,
        status: orders.status,
        totalCents: orders.totalCents,
        subtotalCents: orders.subtotalCents,
        shippingCents: orders.shippingCents,
        shippingAddress: orders.shippingAddress,
        customerName: customers.name,
      })
      .from(orders)
      .leftJoin(customers, eq(customers.id, orders.customerId))
      .where(eq(orders.orderNo, orderNo))
      .limit(1);
    if (!order) return reply.code(404).send({ error: { message: "Order not found" } });

    const items = await db
      .select({ name: orderItems.name, qty: orderItems.qty, unitPriceCents: orderItems.unitPriceCents })
      .from(orderItems)
      .where(eq(orderItems.orderId, sql`(select id from orders where order_no = ${orderNo})`));

    return { ...order, items };
  });
}

export const storeShipping = { freeFromCents: FREE_SHIPPING_FROM_CENTS, flatCents: FLAT_SHIPPING_CENTS };

