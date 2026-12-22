import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { db } from "../../src/db/client";
import { products } from "../../src/db/schema";
import { makeApp, type TestApp } from "../helpers/app";
import { signUpAs } from "../helpers/auth";
import { ensureTestDb, resetDb } from "../helpers/db";
import { createOrder, createProduct } from "../helpers/factories";

let app: TestApp;
let cookie: string;

beforeAll(async () => {
  await ensureTestDb();
  app = await makeApp();
});

beforeEach(async () => {
  await resetDb();
  cookie = (await signUpAs(app, "owner")).cookie;
});

afterAll(async () => {
  await app.close();
});

const checkoutBody = (productId: string, qty = 2) => ({
  customer: { name: "Asha Rao", email: "asha@test.local" },
  address: {
    line1: "12 MG Road",
    city: "Bengaluru",
    region: "Karnataka",
    postalCode: "560001",
  },
  items: [{ productId, qty }],
});

async function stockOf(productId: string) {
  const [row] = await db
    .select({ stock: products.stock })
    .from(products)
    .where(eq(products.id, productId));
  return row?.stock;
}

async function placeOrder(productId: string, qty = 2) {
  const response = await app.inject({
    method: "POST",
    url: "/api/store/orders",
    payload: checkoutBody(productId, qty),
  });
  expect(response.statusCode).toBe(201);
  return response.json() as { orderNo: string; token: string };
}

async function adminOrderId(orderNo: string) {
  const list = await app.inject({
    method: "GET",
    url: `/api/orders?q=${orderNo}`,
    headers: { cookie },
  });
  return list.json().items[0].id as string;
}

describe("inventory lifecycle", () => {
  it("returns stock when an online order is cancelled", async () => {
    const product = await createProduct({ stock: 10 });
    const placed = await placeOrder(product.id);
    expect(await stockOf(product.id)).toBe(8);

    const orderId = await adminOrderId(placed.orderNo);
    const cancelled = await app.inject({
      method: "PATCH",
      url: `/api/orders/${orderId}/status`,
      headers: { cookie },
      payload: { status: "cancelled" },
    });

    expect(cancelled.statusCode).toBe(200);
    expect(await stockOf(product.id)).toBe(10);
  });

  it("does not restock twice on repeated cancellation attempts", async () => {
    const product = await createProduct({ stock: 10 });
    const placed = await placeOrder(product.id);
    const orderId = await adminOrderId(placed.orderNo);

    await app.inject({
      method: "PATCH",
      url: `/api/orders/${orderId}/status`,
      headers: { cookie },
      payload: { status: "cancelled" },
    });
    const second = await app.inject({
      method: "PATCH",
      url: `/api/orders/${orderId}/status`,
      headers: { cookie },
      payload: { status: "cancelled" },
    });

    expect(second.statusCode).toBe(200);
    expect(await stockOf(product.id)).toBe(10);
  });

  it("restocks on a full refund but not a partial one", async () => {
    const product = await createProduct({ stock: 10, priceCents: 50_000 });
    const placed = await placeOrder(product.id);

    await app.inject({
      method: "POST",
      url: `/api/store/orders/${placed.orderNo}/pay`,
      payload: { method: "upi", token: placed.token },
    });
    const orderId = await adminOrderId(placed.orderNo);

    const detail = await app.inject({
      method: "GET",
      url: `/api/orders/${orderId}`,
      headers: { cookie },
    });
    const totalCents = detail.json().totalCents as number;

    const partial = await app.inject({
      method: "PATCH",
      url: `/api/orders/${orderId}/refund`,
      headers: { cookie },
      payload: { amountCents: 10_000, reason: "Partial credit" },
    });
    expect(partial.statusCode).toBe(200);
    expect(await stockOf(product.id)).toBe(8);

    const full = await app.inject({
      method: "PATCH",
      url: `/api/orders/${orderId}/refund`,
      headers: { cookie },
      payload: { amountCents: totalCents - 10_000, reason: "Returned" },
    });
    expect(full.statusCode).toBe(200);
    expect(await stockOf(product.id)).toBe(10);

    const again = await app.inject({
      method: "PATCH",
      url: `/api/orders/${orderId}/refund`,
      headers: { cookie },
      payload: { amountCents: 1_000, reason: "Again" },
    });
    expect(again.statusCode).toBe(409);
  });

  it("leaves manually created orders alone", async () => {
    const product = await createProduct({ stock: 4 });
    const order = await createOrder({ status: "paid", channel: "manual" });

    const response = await app.inject({
      method: "PATCH",
      url: `/api/orders/${order.id}/status`,
      headers: { cookie },
      payload: { status: "cancelled" },
    });

    expect(response.statusCode).toBe(200);
    expect(await stockOf(product.id)).toBe(4);
  });
});
