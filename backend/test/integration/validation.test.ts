import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { makeApp, type TestApp } from "../helpers/app";
import { signUpAs } from "../helpers/auth";
import { ensureTestDb, resetDb } from "../helpers/db";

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

async function get(url: string, headers: Record<string, string> = { cookie }) {
  return app.inject({ method: "GET", url, headers });
}

describe("query validation", () => {
  it("rejects invalid pagination with 422 instead of 500", async () => {
    const response = await get("/api/products?page=0");

    expect(response.statusCode).toBe(422);
    expect(response.json().error.message).toBe("Check the request");
    expect(response.json().error.issues.length).toBeGreaterThan(0);
  });

  it("rejects unknown enum values on list endpoints", async () => {
    const content = await get("/api/content?status=publishedd");
    expect(content.statusCode).toBe(422);

    const discounts = await get("/api/discounts?status=gone");
    expect(discounts.statusCode).toBe(422);

    const customers = await get("/api/customers?segment=alien");
    expect(customers.statusCode).toBe(422);

    const invoices = await get("/api/invoices?status=nope");
    expect(invoices.statusCode).toBe(422);
  });

  it("rejects malformed dates in range queries", async () => {
    expect(
      (await get("/api/dashboard/summary?from=last-week")).statusCode
    ).toBe(422);
    expect((await get("/api/analytics/traffic?preset=99d")).statusCode).toBe(
      422
    );
    expect((await get("/api/reports/sales?to=22-12-2026")).statusCode).toBe(
      422
    );
  });

  it("validates public catalog filters", async () => {
    const bad = await get("/api/store/catalog?minPriceCents=abc", {});
    expect(bad.statusCode).toBe(422);

    const tooMany = await get("/api/store/catalog?limit=500", {});
    expect(tooMany.statusCode).toBe(422);

    const ok = await get("/api/store/catalog?minPriceCents=100&limit=5", {});
    expect(ok.statusCode).toBe(200);
  });

  it("validates coupon payloads", async () => {
    const missingCode = await app.inject({
      method: "POST",
      url: "/api/store/coupons/validate",
      payload: { subtotalCents: 10_000 },
    });
    expect(missingCode.statusCode).toBe(422);

    const emptyBag = await app.inject({
      method: "POST",
      url: "/api/store/coupons/validate",
      payload: { code: "SAVE10", subtotalCents: 0 },
    });
    expect(emptyBag.statusCode).toBe(422);
  });

  it("answers malformed identifiers with 422, not a database error", async () => {
    const response = await get("/api/products/not-a-uuid");

    expect(response.statusCode).toBe(422);
    expect(response.json().error.message).toMatch(/identifier/);
  });

  it("keeps valid filters working", async () => {
    expect((await get("/api/products?page=1&pageSize=5")).statusCode).toBe(200);
    expect((await get("/api/content?status=all&kind=page")).statusCode).toBe(
      200
    );
    expect((await get("/api/team?page=1")).statusCode).toBe(200);
  });
});
