import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { db } from "../../src/db/client";
import { orders, storeSettings } from "../../src/db/schema";
import { makeApp, type TestApp } from "../helpers/app";
import { ensureTestDb, resetDb } from "../helpers/db";
import { createProduct } from "../helpers/factories";

let app: TestApp;

beforeAll(async () => {
  await ensureTestDb();
  app = await makeApp();
});

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await app.close();
});

async function checkout(country: string) {
  const product = await createProduct({ stock: 5, priceCents: 100_000 });
  return app.inject({
    method: "POST",
    url: "/api/store/orders",
    payload: {
      customer: { name: "Asha Rao", email: "asha@test.local" },
      address: {
        line1: "12 MG Road",
        city: "Bengaluru",
        region: "Karnataka",
        postalCode: "560001",
        country,
      },
      items: [{ productId: product.id, qty: 2 }],
    },
  });
}

describe("tax", () => {
  it("charges the configured rate for the shipping country", async () => {
    const response = await checkout("India");
    expect(response.statusCode).toBe(201);

    const body = response.json();
    expect(body.subtotalCents).toBe(200_000);
    expect(body.taxCents).toBe(36_000);
    expect(body.totalCents).toBe(236_000);

    const [row] = await db
      .select({ taxCents: orders.taxCents, totalCents: orders.totalCents })
      .from(orders)
      .where(eq(orders.orderNo, body.orderNo));
    expect(row?.taxCents).toBe(36_000);
    expect(row?.totalCents).toBe(236_000);
  });

  it("uses the rate saved in settings", async () => {
    await db.insert(storeSettings).values({
      key: "taxes",
      value: [{ region: "India", rate: 5 }] as unknown as Record<
        string,
        unknown
      >,
    });

    const response = await checkout("India");
    expect(response.statusCode).toBe(201);
    expect(response.json().taxCents).toBe(10_000);
  });

  it("leaves countries without a configured region untaxed", async () => {
    const response = await checkout("Japan");
    expect(response.statusCode).toBe(201);
    expect(response.json().taxCents).toBe(0);
    expect(response.json().totalCents).toBe(200_000);
  });
});
