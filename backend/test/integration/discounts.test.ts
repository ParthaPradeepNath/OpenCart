import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { makeApp, type TestApp } from "../helpers/app";
import { signUpAs } from "../helpers/auth";
import { ensureTestDb, resetDb } from "../helpers/db";
import { createDiscount } from "../helpers/factories";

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

const DAY = 86_400_000;

function discountPayload(overrides: Record<string, unknown> = {}) {
  return {
    code: "WELCOME10",
    type: "percent",
    value: 10,
    startsAt: new Date(Date.now() - DAY).toISOString(),
    ...overrides,
  };
}

describe("POST /api/discounts", () => {
  it("creates an active discount", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/discounts",
      headers: { cookie },
      payload: discountPayload(),
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({
      code: "WELCOME10",
      status: "active",
      usedCount: 0,
    });
  });

  it("rejects duplicate codes", async () => {
    await createDiscount({ code: "WELCOME10" });

    const response = await app.inject({
      method: "POST",
      url: "/api/discounts",
      headers: { cookie },
      payload: discountPayload(),
    });

    expect(response.statusCode).toBe(409);
  });

  it("requires uppercase codes", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/discounts",
      headers: { cookie },
      payload: discountPayload({ code: "lowercase" }),
    });

    expect(response.statusCode).toBe(422);
  });
});

describe("GET /api/discounts", () => {
  it("derives scheduled and expired statuses", async () => {
    await createDiscount({
      code: "SOON",
      startsAt: new Date(Date.now() + DAY),
    });
    await createDiscount({
      code: "GONE",
      startsAt: new Date(Date.now() - 3 * DAY),
      endsAt: new Date(Date.now() - DAY),
    });
    await createDiscount({ code: "OFF", enabled: false });

    const response = await app.inject({
      method: "GET",
      url: "/api/discounts",
      headers: { cookie },
    });

    const statuses = Object.fromEntries(
      response
        .json()
        .items.map((item: { code: string; status: string }) => [
          item.code,
          item.status,
        ])
    );
    expect(statuses).toEqual({
      SOON: "scheduled",
      GONE: "expired",
      OFF: "disabled",
    });
  });

  it("summarises active codes and redemptions", async () => {
    await createDiscount({ code: "ACTIVE", usedCount: 4 });
    await createDiscount({ code: "OFF", enabled: false });

    const response = await app.inject({
      method: "GET",
      url: "/api/discounts/summary",
      headers: { cookie },
    });

    expect(response.json()).toEqual({
      total: 2,
      active: 1,
      scheduled: 0,
      redemptions: 4,
    });
  });

  it("lists only live codes for the storefront", async () => {
    await createDiscount({ code: "LIVE" });
    await createDiscount({ code: "OFF", enabled: false });
    await createDiscount({
      code: "SOON",
      startsAt: new Date(Date.now() + DAY),
    });

    const response = await app.inject({
      method: "GET",
      url: "/api/discounts/available",
      headers: { cookie },
    });

    expect(
      response.json().items.map((item: { code: string }) => item.code)
    ).toEqual(["LIVE"]);
  });
});

describe("PATCH and DELETE /api/discounts/:id", () => {
  it("updates a discount", async () => {
    const discount = await createDiscount({ code: "EDITME", value: 10 });

    const response = await app.inject({
      method: "PATCH",
      url: `/api/discounts/${discount.id}`,
      headers: { cookie },
      payload: { value: 25 },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ value: 25 });
  });

  it("deletes a discount", async () => {
    const discount = await createDiscount({ code: "DELETEME" });

    const response = await app.inject({
      method: "DELETE",
      url: `/api/discounts/${discount.id}`,
      headers: { cookie },
    });
    expect(response.statusCode).toBe(200);

    const list = await app.inject({
      method: "GET",
      url: "/api/discounts",
      headers: { cookie },
    });
    expect(list.json().total).toBe(0);
  });

  it("returns 404 for unknown discounts", async () => {
    const response = await app.inject({
      method: "DELETE",
      url: "/api/discounts/00000000-0000-4000-8000-000000000000",
      headers: { cookie },
    });

    expect(response.statusCode).toBe(404);
  });
});
