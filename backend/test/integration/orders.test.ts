import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { makeApp, type TestApp } from "../helpers/app";
import { signUpAs } from "../helpers/auth";
import { ensureTestDb, resetDb } from "../helpers/db";
import {
  addOrderItem,
  createCustomer,
  createOrder,
} from "../helpers/factories";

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

async function orderWithCustomer() {
  const customer = await createCustomer({ name: "Asha Rao" });
  const order = await createOrder({
    customerId: customer.id,
    status: "paid",
    paymentStatus: "paid",
    totalCents: 100_000,
  });
  await addOrderItem(order.id);
  await addOrderItem(order.id, { qty: 2 });
  return { customer, order };
}

describe("GET /api/orders", () => {
  it("joins customer details and counts items", async () => {
    const { customer } = await orderWithCustomer();

    const response = await app.inject({
      method: "GET",
      url: "/api/orders",
      headers: { cookie },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ total: 1 });
    expect(response.json().items[0]).toMatchObject({
      customerName: customer.name,
      customerEmail: customer.email,
      itemCount: 2,
    });
  });

  it("counts open orders only", async () => {
    await createOrder({ status: "paid" });
    await createOrder({ status: "pending_payment" });
    await createOrder({ status: "shipped" });

    const response = await app.inject({
      method: "GET",
      url: "/api/orders/open-count",
      headers: { cookie },
    });

    expect(response.json()).toEqual({ count: 2 });
  });

  it("returns full order detail with items and events", async () => {
    const { order } = await orderWithCustomer();

    const response = await app.inject({
      method: "GET",
      url: `/api/orders/${order.id}`,
      headers: { cookie },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().items).toHaveLength(2);
    expect(response.json().customer.name).toBe("Asha Rao");
  });
});

describe("PATCH /api/orders/:id/status", () => {
  it("moves a paid order to shipped and stamps the date", async () => {
    const { order } = await orderWithCustomer();

    const response = await app.inject({
      method: "PATCH",
      url: `/api/orders/${order.id}/status`,
      headers: { cookie },
      payload: { status: "shipped", carrier: "Blue Dart", trackingNo: "BD123" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      status: "shipped",
      carrier: "Blue Dart",
      trackingNo: "BD123",
    });
    expect(response.json().shippedAt).not.toBeNull();
  });

  it("rejects impossible transitions", async () => {
    const { order } = await createOrder({ status: "pending_payment" }).then(
      async (row) => {
        await addOrderItem(row.id);
        return { order: row };
      }
    );

    const response = await app.inject({
      method: "PATCH",
      url: `/api/orders/${order.id}/status`,
      headers: { cookie },
      payload: { status: "delivered" },
    });

    expect(response.statusCode).toBe(409);
    expect(response.json().error.message).toMatch(/Can't move an order/);
  });

  it("rejects unknown statuses", async () => {
    const { order } = await orderWithCustomer();

    const response = await app.inject({
      method: "PATCH",
      url: `/api/orders/${order.id}/status`,
      headers: { cookie },
      payload: { status: "teleported" },
    });

    expect(response.statusCode).toBe(422);
  });

  it("lets support move orders", async () => {
    const { order } = await orderWithCustomer();
    const support = await signUpAs(app, "support");

    const response = await app.inject({
      method: "PATCH",
      url: `/api/orders/${order.id}/status`,
      headers: { cookie: support.cookie },
      payload: { status: "shipped" },
    });

    expect(response.statusCode).toBe(200);
  });
});

describe("PATCH /api/orders/:id/refund", () => {
  it("refunds in full and closes the order", async () => {
    const { order } = await orderWithCustomer();

    const response = await app.inject({
      method: "PATCH",
      url: `/api/orders/${order.id}/refund`,
      headers: { cookie },
      payload: { amountCents: 100_000, reason: "Damaged in transit" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      status: "refunded",
      paymentStatus: "refunded",
    });
  });

  it("keeps the order open for partial refunds", async () => {
    const { order } = await orderWithCustomer();

    const response = await app.inject({
      method: "PATCH",
      url: `/api/orders/${order.id}/refund`,
      headers: { cookie },
      payload: { amountCents: 25_000, reason: "Partial credit" },
    });

    expect(response.json()).toMatchObject({
      status: "paid",
      paymentStatus: "partially_refunded",
    });
  });

  it("rejects refunds larger than the total", async () => {
    const { order } = await orderWithCustomer();

    const response = await app.inject({
      method: "PATCH",
      url: `/api/orders/${order.id}/refund`,
      headers: { cookie },
      payload: { amountCents: 100_001, reason: "Too much" },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.message).toMatch(/larger than/);
  });

  it("does not let support issue refunds", async () => {
    const { order } = await orderWithCustomer();
    const support = await signUpAs(app, "support");

    const response = await app.inject({
      method: "PATCH",
      url: `/api/orders/${order.id}/refund`,
      headers: { cookie: support.cookie },
      payload: { amountCents: 1_000, reason: "Nope" },
    });

    expect(response.statusCode).toBe(403);
  });
});
