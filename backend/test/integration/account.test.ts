import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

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
  cookie = (await signUpAs(app, "customer")).cookie;
});

afterAll(async () => {
  await app.close();
});

function headers() {
  return { cookie };
}

describe("GET /api/account", () => {
  it("creates the customer record on first visit", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/account",
      headers: headers(),
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().customer).toMatchObject({ segment: "retailer" });
    expect(response.json().totals).toEqual({
      orderCount: 0,
      lifetimeCents: 0,
      openCount: 0,
    });
  });
});

describe("PATCH /api/account", () => {
  it("updates the profile across user and customer records", async () => {
    await app.inject({
      method: "GET",
      url: "/api/account",
      headers: headers(),
    });

    const response = await app.inject({
      method: "PATCH",
      url: "/api/account",
      headers: headers(),
      payload: { name: "Asha Rao", phone: "9876543210", emailOptIn: false },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().user.name).toBe("Asha Rao");
    expect(response.json().customer).toMatchObject({
      phone: "9876543210",
      emailOptIn: false,
    });
  });

  it("rejects a too-short name", async () => {
    const response = await app.inject({
      method: "PATCH",
      url: "/api/account",
      headers: headers(),
      payload: { name: "A" },
    });

    expect(response.statusCode).toBe(422);
  });
});

describe("wishlist", () => {
  it("adds, deduplicates and removes favourites", async () => {
    const product = await createProduct();

    const first = await app.inject({
      method: "POST",
      url: "/api/account/wishlist",
      headers: headers(),
      payload: { productId: product.id },
    });
    expect(first.statusCode).toBe(200);
    expect(first.json().wishlist).toHaveLength(1);

    const duplicate = await app.inject({
      method: "POST",
      url: "/api/account/wishlist",
      headers: headers(),
      payload: { productId: product.id },
    });
    expect(duplicate.json().wishlist).toHaveLength(1);

    const removed = await app.inject({
      method: "DELETE",
      url: `/api/account/wishlist/${product.id}`,
      headers: headers(),
    });
    expect(removed.statusCode).toBe(200);
    expect(removed.json().wishlist).toEqual([]);
  });

  it("rejects unknown products", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/account/wishlist",
      headers: headers(),
      payload: { productId: "00000000-0000-4000-8000-000000000000" },
    });

    expect(response.statusCode).toBe(404);
  });

  it("merges a guest wishlist, skipping unknown products", async () => {
    const known = await createProduct();

    const response = await app.inject({
      method: "POST",
      url: "/api/account/wishlist/merge",
      headers: headers(),
      payload: {
        productIds: [
          known.id,
          "00000000-0000-4000-8000-000000000000",
          known.id,
        ],
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().wishlist).toHaveLength(1);
    expect(response.json().wishlist[0].productId).toBe(known.id);
  });

  it("requires a session", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/account/wishlist",
    });

    expect(response.statusCode).toBe(401);
  });
});
