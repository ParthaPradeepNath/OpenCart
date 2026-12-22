import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { makeApp, type TestApp } from "../helpers/app";
import { signUpAs } from "../helpers/auth";
import { ensureTestDb, resetDb } from "../helpers/db";

let app: TestApp;

beforeAll(async () => {
  await ensureTestDb();
  app = await makeApp();
});

beforeEach(resetDb);

afterAll(async () => {
  await app.close();
});

describe("access control", () => {
  it("requires a session on admin routes", async () => {
    for (const url of ["/api/orders", "/api/customers", "/api/settings"])
      expect((await app.inject({ method: "GET", url })).statusCode).toBe(401);
  });

  it("keeps buyer accounts inside the buyer portal", async () => {
    const { cookie } = await signUpAs(app, "customer");

    const admin = await app.inject({
      method: "GET",
      url: "/api/products",
      headers: { cookie },
    });
    expect(admin.statusCode).toBe(403);
    expect(admin.json().error.message).toMatch(/buyer portal/);

    const account = await app.inject({
      method: "GET",
      url: "/api/account",
      headers: { cookie },
    });
    expect(account.statusCode).toBe(200);
    expect(account.json().user.role).toBe("customer");
  });

  it("exposes the session user on /api/me", async () => {
    const { email, cookie } = await signUpAs(app, "owner");

    const response = await app.inject({
      method: "GET",
      url: "/api/me",
      headers: { cookie },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().user).toMatchObject({ email, role: "owner" });
  });

  it("lets support read orders but not touch the catalog", async () => {
    const { cookie } = await signUpAs(app, "support");

    const orders = await app.inject({
      method: "GET",
      url: "/api/orders",
      headers: { cookie },
    });
    expect(orders.statusCode).toBe(200);

    const products = await app.inject({
      method: "POST",
      url: "/api/products",
      headers: { cookie },
      payload: {
        name: "Nope",
        slug: "nope",
        sku: "NOPE",
        priceCents: 1,
        stock: 1,
      },
    });
    expect(products.statusCode).toBe(403);
    expect(products.json().error.message).toMatch(/support/);
  });
});
