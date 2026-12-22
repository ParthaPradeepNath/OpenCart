import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { db } from "../../src/db/client";
import { customers, discounts, orders, products } from "../../src/db/schema";
import { makeApp, type TestApp } from "../helpers/app";
import { ensureTestDb, resetDb } from "../helpers/db";
import {
  createCategory,
  createDiscount,
  createProduct,
} from "../helpers/factories";

let app: TestApp;

beforeAll(async () => {
  await ensureTestDb();
  app = await makeApp();
});

beforeEach(resetDb);

afterAll(async () => {
  await app.close();
});

type Product = { id: string };

function checkoutBody(
  items: Product[],
  overrides: Record<string, unknown> = {}
) {
  return {
    customer: {
      name: "Asha Rao",
      email: "asha@test.local",
      phone: "9876543210",
    },
    address: {
      line1: "12 MG Road",
      city: "Bengaluru",
      region: "Karnataka",
      postalCode: "560001",
    },
    items: items.map((product) => ({ productId: product.id, qty: 2 })),
    ...overrides,
  };
}

describe("GET /api/store/catalog", () => {
  it("lists only active products with facets and category counts", async () => {
    const category = await createCategory({ name: "Audio", slug: "audio" });
    await createProduct({
      name: "Speaker",
      categoryId: category.id,
      status: "active",
      priceCents: 20_000,
      stock: 4,
      compareAtCents: 30_000,
    });
    await createProduct({ status: "active", priceCents: 80_000, stock: 0 });
    await createProduct({ status: "draft" });

    const response = await app.inject({
      method: "GET",
      url: "/api/store/catalog",
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.total).toBe(2);
    expect(body.products).toHaveLength(2);
    expect(body.facets).toMatchObject({
      priceMinCents: 20_000,
      priceMaxCents: 80_000,
      onSaleCount: 1,
      inStockCount: 1,
    });
    expect(body.categories[0]).toMatchObject({ slug: "audio", count: 1 });
  });

  it("hides inactive products from the detail endpoint", async () => {
    const archived = await createProduct({ status: "archived" });

    const response = await app.inject({
      method: "GET",
      url: `/api/store/products/${archived.slug}`,
    });

    expect(response.statusCode).toBe(404);
  });
});

describe("POST /api/store/orders", () => {
  it("places an order, charges flat shipping and decrements stock", async () => {
    const product = await createProduct({ priceCents: 50_000, stock: 10 });

    const response = await app.inject({
      method: "POST",
      url: "/api/store/orders",
      payload: checkoutBody([product]),
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({
      subtotalCents: 100_000,
      shippingCents: 9_900,
      discountCents: 0,
      totalCents: 109_900,
      itemCount: 2,
      status: "pending_payment",
      paymentMethod: "upi",
      shippingMethod: "standard",
    });
    expect(response.json().orderNo).toMatch(/^\d+$/);
    expect(response.json().token).toHaveLength(18);

    const [updated] = await db
      .select()
      .from(products)
      .where(eq(products.id, product.id));
    expect(updated?.stock).toBe(8);

    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.email, "asha@test.local"));
    expect(customer?.name).toBe("Asha Rao");

    const [order] = await db.select().from(orders);
    expect(order).toMatchObject({
      status: "pending_payment",
      paymentStatus: "pending",
      channel: "online_store",
    });
  });

  it("waives standard shipping above the free threshold", async () => {
    const product = await createProduct({ priceCents: 50_000, stock: 10 });

    const response = await app.inject({
      method: "POST",
      url: "/api/store/orders",
      payload: {
        ...checkoutBody([product]),
        items: [{ productId: product.id, qty: 3 }],
      },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({
      subtotalCents: 150_000,
      shippingCents: 0,
      totalCents: 150_000,
    });
  });

  it("refuses to oversell", async () => {
    const product = await createProduct({ stock: 3 });

    const response = await app.inject({
      method: "POST",
      url: "/api/store/orders",
      payload: {
        ...checkoutBody([product]),
        items: [{ productId: product.id, qty: 5 }],
      },
    });

    expect(response.statusCode).toBe(409);
    expect(response.json().error.message).toMatch(/only has 3 left/);
  });

  it("rejects products that are not on sale", async () => {
    const product = await createProduct({ status: "draft" });

    const response = await app.inject({
      method: "POST",
      url: "/api/store/orders",
      payload: checkoutBody([product]),
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.message).toMatch(/no longer available/);
  });

  it("applies a percentage coupon and counts the redemption", async () => {
    const product = await createProduct({ priceCents: 50_000, stock: 10 });
    const discount = await createDiscount({ code: "TENOFF", value: 10 });

    const response = await app.inject({
      method: "POST",
      url: "/api/store/orders",
      payload: checkoutBody([product], { discountCode: "tenoff" }),
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({
      discountCents: 10_000,
      shippingCents: 9_900,
      totalCents: 99_900,
      discountCode: "TENOFF",
    });

    const [row] = await db
      .select()
      .from(discounts)
      .where(eq(discounts.id, discount.id));
    expect(row?.usedCount).toBe(1);
  });

  it("rejects a coupon below its minimum spend", async () => {
    const product = await createProduct({ priceCents: 50_000 });
    await createDiscount({ code: "BIGSPEND", minSpendCents: 500_000 });

    const response = await app.inject({
      method: "POST",
      url: "/api/store/orders",
      payload: checkoutBody([product], { discountCode: "BIGSPEND" }),
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.message).toMatch(/can’t be used/);
  });

  it("replays an idempotent checkout without charging twice", async () => {
    const product = await createProduct({ priceCents: 50_000, stock: 10 });
    const payload = checkoutBody([product], { idempotencyKey: "test-key-1" });

    const first = await app.inject({
      method: "POST",
      url: "/api/store/orders",
      payload,
    });
    const second = await app.inject({
      method: "POST",
      url: "/api/store/orders",
      payload,
    });

    expect(first.statusCode).toBe(201);
    expect(second.statusCode).toBe(201);
    expect(second.json().orderNo).toBe(first.json().orderNo);
    expect(second.json().token).toBe(first.json().token);

    const [updated] = await db
      .select()
      .from(products)
      .where(eq(products.id, product.id));
    expect(updated?.stock).toBe(8);
  });
});

describe("POST /api/store/orders/:orderNo/pay", () => {
  async function placeOrder(overrides: Record<string, unknown> = {}) {
    const product = await createProduct({ priceCents: 50_000, stock: 10 });
    const response = await app.inject({
      method: "POST",
      url: "/api/store/orders",
      payload: checkoutBody([product], overrides),
    });
    return response.json() as {
      orderNo: string;
      token: string;
      totalCents: number;
    };
  }

  it("captures payment and exposes the order with its token", async () => {
    const placed = await placeOrder();

    const response = await app.inject({
      method: "POST",
      url: `/api/store/orders/${placed.orderNo}/pay`,
      payload: { method: "upi", token: placed.token },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      orderNo: `#${placed.orderNo}`,
      status: "paid",
      paymentStatus: "paid",
      paymentMethod: "upi",
    });
    expect(response.json().paidAt).not.toBeNull();
    expect(
      response.json().events.map((event: { type: string }) => event.type)
    ).toEqual(expect.arrayContaining(["created", "payment"]));

    const view = await app.inject({
      method: "GET",
      url: `/api/store/orders/${placed.orderNo}?t=${placed.token}`,
    });
    expect(view.statusCode).toBe(200);
    expect(view.json().status).toBe("paid");
  });

  it("hides orders without a token or session", async () => {
    const placed = await placeOrder();

    const response = await app.inject({
      method: "GET",
      url: `/api/store/orders/${placed.orderNo}`,
    });

    expect(response.statusCode).toBe(404);
  });

  it("rejects payments with a bad token", async () => {
    const placed = await placeOrder();

    const response = await app.inject({
      method: "POST",
      url: `/api/store/orders/${placed.orderNo}/pay`,
      payload: { method: "card", token: "wrong-token" },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json().error.message).toMatch(/expired/);
  });

  it("rejects unknown payment methods and orders", async () => {
    const placed = await placeOrder();

    const badMethod = await app.inject({
      method: "POST",
      url: `/api/store/orders/${placed.orderNo}/pay`,
      payload: { method: "bitcoin", token: placed.token },
    });
    expect(badMethod.statusCode).toBe(422);

    const missing = await app.inject({
      method: "POST",
      url: "/api/store/orders/99999999/pay",
      payload: { method: "upi", token: placed.token },
    });
    expect(missing.statusCode).toBe(404);
  });

  it("confirms cash on delivery without marking it paid", async () => {
    const placed = await placeOrder({ paymentMethod: "cod" });

    const response = await app.inject({
      method: "POST",
      url: `/api/store/orders/${placed.orderNo}/pay`,
      payload: { method: "cod", token: placed.token },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      status: "paid",
      paymentStatus: "pending",
    });
  });
});

describe("POST /api/store/newsletter", () => {
  it("validates the email address", async () => {
    const invalid = await app.inject({
      method: "POST",
      url: "/api/store/newsletter",
      payload: { email: "nope" },
    });
    expect(invalid.statusCode).toBe(422);

    const valid = await app.inject({
      method: "POST",
      url: "/api/store/newsletter",
      payload: { email: "Reader@Example.com" },
    });
    expect(valid.statusCode).toBe(200);
    expect(valid.json()).toMatchObject({
      ok: true,
      email: "reader@example.com",
    });
  });
});
