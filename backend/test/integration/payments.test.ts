import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { db } from "../../src/db/client";
import { invoices, transactions } from "../../src/db/schema";
import { makeApp, type TestApp } from "../helpers/app";
import { signUpAs } from "../helpers/auth";
import { ensureTestDb, resetDb } from "../helpers/db";
import { createProduct } from "../helpers/factories";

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

async function placeOrder(productId: string) {
  const response = await app.inject({
    method: "POST",
    url: "/api/store/orders",
    payload: {
      customer: { name: "Asha Rao", email: "asha@test.local" },
      address: {
        line1: "12 MG Road",
        city: "Bengaluru",
        region: "Karnataka",
        postalCode: "560001",
      },
      items: [{ productId, qty: 1 }],
    },
  });
  expect(response.statusCode).toBe(201);
  return response.json() as { orderNo: string; token: string };
}

async function orderIdFor(orderNo: string) {
  const list = await app.inject({
    method: "GET",
    url: `/api/orders?q=${orderNo}`,
    headers: { cookie },
  });
  return list.json().items[0].id as string;
}

describe("payment records", () => {
  it("issues an invoice and a captured transaction when an order is paid", async () => {
    const product = await createProduct({ stock: 5, priceCents: 50_000 });
    const placed = await placeOrder(product.id);

    const paid = await app.inject({
      method: "POST",
      url: `/api/store/orders/${encodeURIComponent(placed.orderNo)}/pay`,
      payload: { method: "card", token: placed.token },
    });
    expect(paid.statusCode).toBe(200);
    expect(paid.json().invoiceNo).toMatch(/^INV-\d{4}-\d+$/);

    const orderId = await orderIdFor(placed.orderNo);

    const [invoice] = await db
      .select()
      .from(invoices)
      .where(eq(invoices.orderId, orderId));
    expect(invoice?.status).toBe("paid");
    expect(invoice?.paidAt).not.toBeNull();
    expect(invoice?.totalCents).toBe(paid.json().totalCents);

    const rows = await db
      .select()
      .from(transactions)
      .where(eq(transactions.orderId, orderId));
    expect(rows).toHaveLength(1);
    expect(rows[0]?.amountCents).toBe(invoice?.totalCents);
    expect(rows[0]?.status).toBe("succeeded");
    expect(rows[0]?.netCents).toBe(
      (rows[0]?.amountCents ?? 0) - (rows[0]?.feeCents ?? 0)
    );
  });

  it("records cash on delivery as an open invoice with no transaction", async () => {
    const product = await createProduct({ stock: 5, priceCents: 50_000 });
    const placed = await placeOrder(product.id);

    await app.inject({
      method: "POST",
      url: `/api/store/orders/${encodeURIComponent(placed.orderNo)}/pay`,
      payload: { method: "cod", token: placed.token },
    });

    const orderId = await orderIdFor(placed.orderNo);
    const [invoice] = await db
      .select()
      .from(invoices)
      .where(eq(invoices.orderId, orderId));
    expect(invoice?.status).toBe("open");
    expect(invoice?.paidAt).toBeNull();

    const rows = await db
      .select()
      .from(transactions)
      .where(eq(transactions.orderId, orderId));
    expect(rows).toHaveLength(0);
  });

  it("writes a negative transaction and closes the invoice on a full refund", async () => {
    const product = await createProduct({ stock: 5, priceCents: 50_000 });
    const placed = await placeOrder(product.id);

    const paid = await app.inject({
      method: "POST",
      url: `/api/store/orders/${encodeURIComponent(placed.orderNo)}/pay`,
      payload: { method: "upi", token: placed.token },
    });
    const totalCents = paid.json().totalCents as number;
    const orderId = await orderIdFor(placed.orderNo);

    const refund = await app.inject({
      method: "PATCH",
      url: `/api/orders/${orderId}/refund`,
      headers: { cookie },
      payload: { amountCents: totalCents, reason: "Returned" },
    });
    expect(refund.statusCode).toBe(200);

    const rows = await db
      .select()
      .from(transactions)
      .where(eq(transactions.orderId, orderId));
    expect(rows).toHaveLength(2);
    const credit = rows.find((row) => row.amountCents < 0);
    expect(credit?.amountCents).toBe(-totalCents);

    const [invoice] = await db
      .select()
      .from(invoices)
      .where(eq(invoices.orderId, orderId));
    expect(invoice?.status).toBe("refunded");
  });
});
