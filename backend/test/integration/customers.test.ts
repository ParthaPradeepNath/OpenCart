import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { makeApp, type TestApp } from "../helpers/app";
import { signUpAs } from "../helpers/auth";
import { ensureTestDb, resetDb } from "../helpers/db";
import { createCustomer, createOrder } from "../helpers/factories";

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

async function customerWithHistory() {
  const customer = await createCustomer({ name: "Asha Rao" });
  const address = {
    line1: "12 MG Road",
    city: "Bengaluru",
    region: "Karnataka",
    postalCode: "560001",
    country: "India",
  };
  await createOrder({
    customerId: customer.id,
    status: "paid",
    paymentStatus: "paid",
    totalCents: 60_000,
    shippingAddress: address,
  });
  await createOrder({
    customerId: customer.id,
    status: "cancelled",
    totalCents: 40_000,
    shippingAddress: address,
  });
  return customer;
}

describe("GET /api/customers", () => {
  it("aggregates order count and paid spend", async () => {
    await customerWithHistory();

    const response = await app.inject({
      method: "GET",
      url: "/api/customers",
      headers: { cookie },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().items[0]).toMatchObject({
      name: "Asha Rao",
      orderCount: 2,
      spentCents: 60_000,
    });
  });

  it("filters by segment", async () => {
    await createCustomer({ segment: "retailer" });
    await createCustomer({ segment: "wholesaler" });

    const response = await app.inject({
      method: "GET",
      url: "/api/customers?segment=wholesaler",
      headers: { cookie },
    });

    expect(response.json().total).toBe(1);
    expect(response.json().items[0].segment).toBe("wholesaler");
  });
});

describe("GET /api/customers/:id", () => {
  it("returns order history, stats and unique addresses", async () => {
    const customer = await customerWithHistory();

    const response = await app.inject({
      method: "GET",
      url: `/api/customers/${customer.id}`,
      headers: { cookie },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().orders).toHaveLength(2);
    expect(response.json().stats).toMatchObject({
      orderCount: 2,
      paidOrderCount: 1,
      spentCents: 60_000,
      averageOrderCents: 60_000,
    });
    expect(response.json().addresses).toHaveLength(1);
  });

  it("returns 404 for an unknown customer", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/customers/00000000-0000-4000-8000-000000000000",
      headers: { cookie },
    });

    expect(response.statusCode).toBe(404);
  });
});

describe("PATCH /api/customers/:id", () => {
  it("updates the segment and tags", async () => {
    const customer = await createCustomer();

    const response = await app.inject({
      method: "PATCH",
      url: `/api/customers/${customer.id}`,
      headers: { cookie },
      payload: { segment: "distributor", tags: ["vip"] },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      segment: "distributor",
      tags: ["vip"],
    });
  });

  it("rejects invalid segments", async () => {
    const customer = await createCustomer();

    const response = await app.inject({
      method: "PATCH",
      url: `/api/customers/${customer.id}`,
      headers: { cookie },
      payload: { segment: "alien" },
    });

    expect(response.statusCode).toBe(422);
  });
});

describe("POST /api/customers/:id/anonymise", () => {
  it("scrubs personal data and refuses a second pass", async () => {
    const customer = await createCustomer({ name: "Asha Rao" });

    const first = await app.inject({
      method: "POST",
      url: `/api/customers/${customer.id}/anonymise`,
      headers: { cookie },
    });
    expect(first.statusCode).toBe(200);
    expect(first.json()).toMatchObject({
      name: "Anonymised customer",
      anonymisedAt: expect.any(String),
    });

    const second = await app.inject({
      method: "POST",
      url: `/api/customers/${customer.id}/anonymise`,
      headers: { cookie },
    });
    expect(second.statusCode).toBe(409);
  });

  it("restricts anonymisation to the owner", async () => {
    const customer = await createCustomer();
    const support = await signUpAs(app, "support");

    const response = await app.inject({
      method: "POST",
      url: `/api/customers/${customer.id}/anonymise`,
      headers: { cookie: support.cookie },
    });

    expect(response.statusCode).toBe(403);
  });
});
