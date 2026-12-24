import {
  type CheckoutResult,
  checkoutSchema,
  type CouponCheck,
  formatCents,
  PAYMENT_METHODS,
  type PaymentMethod,
  type StoreCategory,
} from "@opencart/shared";
import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lte,
  or,
  sql,
} from "drizzle-orm";
import type { Request, Response } from "express";

import { db } from "../db/client";
import {
  categories,
  contentPages,
  customers,
  discounts,
  orderEvents,
  orderItems,
  orders,
  products,
  reviews,
} from "../db/schema";
import {
  orderPlacedMail,
  paymentReceiptMail,
} from "../services/email-templates";
import { sendMail } from "../services/mail.service";
import { imageFields } from "../services/media.service";
import {
  issueInvoiceForPayment,
  recordCapturedPayment,
} from "../services/payments.service";
import {
  readSettings,
  taxCentsFor,
  taxRateFor,
  taxRegionFor,
} from "../services/settings.service";
import {
  evaluateCoupon,
  nextOrderNo,
  orderView,
  productColumns,
  recentCheckouts,
  shippingFor,
  toProduct,
  viewableOrder,
} from "../services/store.service";
import {
  matchesOrderToken,
  normalizeOrderNo,
  publicOrderNo,
  signOrderToken,
} from "../utils/order-number";
import { catalogQuerySchema, couponValidateSchema } from "../validators/store";

export async function getStoreCatalog(request: Request, response: Response) {
  const query = catalogQuerySchema.parse(request.query);
  const perPage = query.limit;
  const page = query.page;
  const sort = query.sort;

  const filters = [eq(products.status, "active")];
  if (query.q) {
    const term = `%${query.q.trim()}%`;
    const match = or(
      ilike(products.name, term),
      ilike(products.description, term),
      ilike(products.sku, term)
    );
    if (match) filters.push(match);
  }
  if (query.category) filters.push(eq(categories.slug, query.category));
  if (query.minPriceCents !== undefined)
    filters.push(gte(products.priceCents, query.minPriceCents));
  if (query.maxPriceCents !== undefined)
    filters.push(lte(products.priceCents, query.maxPriceCents));
  if (query.minRating !== undefined)
    filters.push(gte(products.rating, query.minRating));
  if (query.inStock === "1") filters.push(sql`${products.stock} > 0`);
  if (query.onSale === "1")
    filters.push(sql`${products.compareAtCents} > ${products.priceCents}`);

  const where = and(...filters);
  const orderBy =
    sort === "price-asc"
      ? [asc(products.priceCents)]
      : sort === "price-desc"
        ? [desc(products.priceCents)]
        : sort === "newest"
          ? [desc(products.createdAt), desc(products.rating)]
          : sort === "best-selling"
            ? [
                sql`coalesce((select sum(oi.qty) from order_items oi where oi.product_id = ${products.id}), 0) desc`,
                desc(products.rating),
              ]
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
        imageKey: categories.imageKey,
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

  response.json({
    categories: categoryRows.map((row) => {
      const { imageUrl, imageSrcSet } = imageFields(row.imageKey);
      return {
        id: row.id,
        name: row.name,
        slug: row.slug,
        count: Number(row.count),
        imageUrl,
        imageSrcSet,
      } satisfies StoreCategory;
    }),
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
  });
  return;
}

export async function getStoreProductsSlug(
  request: Request,
  response: Response
) {
  const { slug } = request.params as { slug: string };
  const [row] = await db
    .select(productColumns)
    .from(products)
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .where(and(eq(products.slug, slug), eq(products.status, "active")))
    .limit(1);
  if (!row) {
    response.status(404).json({ error: { message: "Product not found" } });
    return;
  }

  const relatedRows = row.categorySlug
    ? await db
        .select(productColumns)
        .from(products)
        .leftJoin(categories, eq(categories.id, products.categoryId))
        .where(
          and(
            eq(products.status, "active"),
            eq(categories.slug, row.categorySlug),
            sql`${products.id} <> ${row.id}`
          )
        )
        .orderBy(desc(products.rating))
        .limit(4)
    : [];

  response.json({ ...toProduct(row), related: relatedRows.map(toProduct) });
  return;
}

export async function postStoreCouponsValidate(
  request: Request,
  response: Response
) {
  const parsed = couponValidateSchema.safeParse(request.body ?? {});
  if (!parsed.success) {
    response.status(422).json({
      error: {
        message: parsed.error.issues[0]?.message ?? "Check the discount code",
      },
    });
    return;
  }
  const code = parsed.data.code;
  const subtotalCents = parsed.data.subtotalCents;

  const outcome = await evaluateCoupon(code, subtotalCents);
  const result: CouponCheck = outcome.valid
    ? {
        code: outcome.code,
        valid: true,
        message: outcome.freeShipping
          ? `Free shipping with ${outcome.code}`
          : `${outcome.code} applied`,
        discountCents: outcome.discountCents,
        freeShipping: outcome.freeShipping,
      }
    : {
        code: outcome.code,
        valid: false,
        message: outcome.message,
        discountCents: 0,
        freeShipping: false,
      };

  response.json(result);
  return;
}

export async function postStoreOrders(request: Request, response: Response) {
  const parsed = checkoutSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(422).json({
      error: {
        message:
          parsed.error.issues[0]?.message ?? "Check the checkout details",
      },
    });
    return;
  }
  const input = parsed.data;

  if (input.idempotencyKey) {
    const cached = recentCheckouts.get(input.idempotencyKey);
    if (cached && cached.expiresAt > Date.now()) {
      const existing = await orderView(cached.orderNo);
      if (existing) {
        response.status(201).json({
          orderNo: publicOrderNo(existing.orderNo),
          token: cached.token,
          status: existing.status,
          paymentMethod: input.paymentMethod,
          shippingMethod: existing.shippingMethod,
          totalCents: existing.totalCents,
          subtotalCents: existing.subtotalCents,
          shippingCents: existing.shippingCents,
          taxCents: existing.taxCents,
          discountCents: existing.discountCents,
          itemCount: existing.items.reduce((sum, item) => sum + item.qty, 0),
          discountCode: null,
        } satisfies CheckoutResult);
        return;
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
  if (rows.length === 0) {
    response
      .status(422)
      .json({ error: { message: "Those products are no longer available" } });
    return;
  }

  const byId = new Map(rows.map((row) => [row.id, row]));
  const lines = input.items
    .map((item) => {
      const product = byId.get(item.productId);
      return product ? { product, qty: item.qty } : null;
    })
    .filter(
      (line): line is { product: (typeof rows)[number]; qty: number } =>
        line !== null
    );
  if (lines.length !== input.items.length) {
    response.status(422).json({
      error: { message: "One of those products is no longer available" },
    });
    return;
  }

  const soldOut = lines.find((line) => line.product.stock < line.qty);
  if (soldOut) {
    response.status(409).json({
      error: {
        message: `${soldOut.product.name} only has ${soldOut.product.stock} left`,
      },
    });
    return;
  }

  const subtotalCents = lines.reduce(
    (sum, line) => sum + line.product.priceCents * line.qty,
    0
  );
  let shippingCents = shippingFor(input.shippingMethod, subtotalCents);
  let discountCents = 0;
  let appliedCode: string | null = null;

  if (input.discountCode) {
    const outcome = await evaluateCoupon(input.discountCode, subtotalCents);
    if (!outcome.valid) {
      response.status(422).json({ error: { message: outcome.message } });
      return;
    }
    appliedCode = outcome.code;
    discountCents = outcome.discountCents;
    if (outcome.freeShipping) shippingCents = 0;
  }

  const settings = await readSettings();
  const taxRate = taxRateFor(settings.taxes, input.address.country);
  const taxCents = taxCentsFor(
    Math.max(subtotalCents - discountCents, 0),
    taxRate
  );

  const totalCents =
    Math.max(subtotalCents - discountCents, 0) + shippingCents + taxCents;

  const email = input.customer.email.trim().toLowerCase();
  const [existingCustomer] = await db
    .select()
    .from(customers)
    .where(eq(customers.email, email))
    .limit(1);
  let customerId = existingCustomer?.id ?? null;
  if (!customerId) {
    const [created] = await db
      .insert(customers)
      .values({
        name: input.customer.name.trim(),
        email,
        phone: input.customer.phone ?? null,
        segment: "retailer",
        tags: ["online-store"],
      })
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
        .set({
          stock: sql`${products.stock} - ${line.qty}`,
          updatedAt: new Date(),
        })
        .where(
          and(eq(products.id, line.product.id), gte(products.stock, line.qty))
        )
        .returning({ id: products.id });
      if (updated.length === 0)
        throw new Error(`${line.product.name} just sold out`);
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
        taxCents,
        totalCents,
        shippingAddress: {
          ...input.address,
          country: input.address.country || "India",
        },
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
      }))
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
        taxCents,
        taxRate,
      },
    });

    if (appliedCode) {
      await tx
        .update(discounts)
        .set({ usedCount: sql`${discounts.usedCount} + 1` })
        .where(eq(discounts.code, appliedCode));
    }

    return order;
  });

  const token = signOrderToken(result.orderNo);
  if (input.idempotencyKey) {
    recentCheckouts.set(input.idempotencyKey, {
      orderNo: result.orderNo,
      token,
      expiresAt: Date.now() + 10 * 60 * 1000,
    });
  }

  const placedView = await orderView(result.orderNo);
  if (placedView?.customerEmail)
    void sendMail({
      to: placedView.customerEmail,
      ...orderPlacedMail(placedView, token),
    });

  const checkoutResult: CheckoutResult = {
    orderNo: publicOrderNo(result.orderNo),
    token,
    status: "pending_payment",
    paymentMethod: input.paymentMethod,
    shippingMethod: input.shippingMethod,
    totalCents,
    subtotalCents,
    shippingCents,
    taxCents,
    discountCents,
    itemCount: lines.reduce((sum, line) => sum + line.qty, 0),
    discountCode: appliedCode,
  };
  response.status(201).json(checkoutResult);
  return;
}

export async function postStoreOrdersOrderNoPay(
  request: Request,
  response: Response
) {
  const orderNo = normalizeOrderNo(
    (request.params as { orderNo: string }).orderNo
  );
  const body = request.body as { method?: string; token?: string } | undefined;
  const method = PAYMENT_METHODS.includes(body?.method as PaymentMethod)
    ? (body?.method as PaymentMethod)
    : null;
  if (!method) {
    response
      .status(422)
      .json({ error: { message: "Choose how you want to pay" } });
    return;
  }

  const [order] = await db
    .select({
      id: orders.id,
      status: orders.status,
      totalCents: orders.totalCents,
    })
    .from(orders)
    .where(eq(orders.orderNo, orderNo))
    .limit(1);
  if (!order) {
    response.status(404).json({ error: { message: "Order not found" } });
    return;
  }

  if (
    !matchesOrderToken(orderNo, body?.token) &&
    !(await viewableOrder(request, orderNo))
  ) {
    response
      .status(403)
      .json({ error: { message: "That payment link has expired" } });
    return;
  }
  if (order.status === "cancelled" || order.status === "refunded") {
    response
      .status(409)
      .json({ error: { message: "This order can no longer be paid" } });
    return;
  }
  if (order.status !== "pending_payment") {
    response.json(await orderView(orderNo));
    return;
  }

  await db.transaction(async (tx) => {
    const invoice = await issueInvoiceForPayment(tx, {
      orderId: order.id,
      orderNo,
      totalCents: order.totalCents,
      method,
    });

    if (method === "cod") {
      await tx
        .update(orders)
        .set({
          status: "paid",
          paymentStatus: "pending",
          updatedAt: new Date(),
        })
        .where(eq(orders.id, order.id));
      await tx.insert(orderEvents).values({
        orderId: order.id,
        type: "payment",
        message: `Cash on delivery selected · collect ${formatCents(order.totalCents)} at the door`,
        payload: {
          method: "cod",
          gateway: "mock",
          outcome: "cod_confirmed",
          invoiceNo: invoice?.invoiceNo,
        },
      });
      return;
    }

    await tx
      .update(orders)
      .set({
        status: "paid",
        paymentStatus: "paid",
        paidAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id));
    const payment = await recordCapturedPayment(tx, {
      orderId: order.id,
      orderNo,
      totalCents: order.totalCents,
      method,
    });
    await tx.insert(orderEvents).values({
      orderId: order.id,
      type: "payment",
      message: `${formatCents(order.totalCents)} received via ${method === "upi" ? "UPI" : "card"} · mock gateway`,
      payload: {
        method,
        gateway: "mock",
        outcome: "captured",
        invoiceNo: invoice?.invoiceNo,
        transactionId: payment?.id,
      },
    });
  });

  const paidView = await orderView(orderNo);
  if (paidView?.customerEmail && method !== "cod")
    void sendMail({
      to: paidView.customerEmail,
      ...paymentReceiptMail(paidView),
    });

  response.json(paidView);
  return;
}

export async function getStoreOrdersOrderNo(
  request: Request,
  response: Response
) {
  const orderNo = normalizeOrderNo(
    (request.params as { orderNo: string }).orderNo
  );
  const view = await viewableOrder(request, orderNo);
  if (!view) {
    response.status(404).json({ error: { message: "Order not found" } });
    return;
  }
  response.json(view);
  return;
}

export async function getStoreTaxes(_request: Request, response: Response) {
  const settings = await readSettings();
  const country = "India";
  response.json({
    country,
    region: taxRegionFor(country),
    rate: taxRateFor(settings.taxes, country),
  });
  return;
}

export async function getStorePages(_request: Request, response: Response) {
  const rows = await db
    .select({ title: contentPages.title, slug: contentPages.slug })
    .from(contentPages)
    .where(eq(contentPages.status, "published"))
    .orderBy(asc(contentPages.title));
  response.json({ pages: rows });
  return;
}

export async function getStorePagesSlug(request: Request, response: Response) {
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
    .where(
      and(eq(contentPages.slug, slug), eq(contentPages.status, "published"))
    )
    .limit(1);
  if (!page) {
    response.status(404).json({ error: { message: "Page not found" } });
    return;
  }
  response.json({ ...page, updatedAt: page.updatedAt.toISOString() });
  return;
}

export async function postStoreNewsletter(
  request: Request,
  response: Response
) {
  const body = request.body as { email?: string } | undefined;
  const email = body?.email?.trim().toLowerCase() ?? "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    response.status(422).json({ error: { message: "Enter a valid email" } });
    return;
  }
  newsletterSignups.set(email, new Date().toISOString());
  response.json({ ok: true, email });
  return;
}

const newsletterSignups = new Map<string, string>();

export async function getStoreProductReviews(
  request: Request,
  response: Response
) {
  const { slug } = request.params as { slug: string };
  const [product] = await db
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.slug, slug), eq(products.status, "active")))
    .limit(1);
  if (!product) {
    response.status(404).json({ error: { message: "Product not found" } });
    return;
  }

  const [rows, counts] = await Promise.all([
    db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        title: reviews.title,
        body: reviews.body,
        verified: reviews.verified,
        createdAt: reviews.createdAt,
        name: customers.name,
      })
      .from(reviews)
      .innerJoin(customers, eq(customers.id, reviews.customerId))
      .where(eq(reviews.productId, product.id))
      .orderBy(desc(reviews.createdAt))
      .limit(50),
    db
      .select({
        rating: reviews.rating,
        count: sql<number>`count(*)::int`,
      })
      .from(reviews)
      .where(eq(reviews.productId, product.id))
      .groupBy(reviews.rating),
  ]);

  const count = counts.reduce((sum, row) => sum + Number(row.count), 0);
  const total = counts.reduce(
    (sum, row) => sum + Number(row.count) * row.rating,
    0
  );
  const average = count === 0 ? 0 : Math.round((total / count) * 10) / 10;

  response.json({
    summary: {
      average,
      count,
      breakdown: [5, 4, 3, 2, 1].map((rating) => ({
        rating,
        count: Number(counts.find((row) => row.rating === rating)?.count ?? 0),
      })),
    },
    items: rows.map((row) => {
      const parts = row.name.trim().split(/\s+/);
      const first = parts[0] ?? "Buyer";
      const last = parts.length > 1 ? parts[parts.length - 1] : undefined;
      return {
        id: row.id,
        rating: row.rating,
        title: row.title,
        body: row.body,
        author: last ? `${first} ${last[0]}.` : first,
        verified: row.verified,
        createdAt: row.createdAt.toISOString(),
      };
    }),
  });
  return;
}
