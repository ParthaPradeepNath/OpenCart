import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { db } from "../../src/db/client";
import { auditLog } from "../../src/db/schema";
import { makeApp, type TestApp } from "../helpers/app";
import { signUpAs } from "../helpers/auth";
import { ensureTestDb, resetDb } from "../helpers/db";
import { createCategory, createProduct } from "../helpers/factories";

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

function productPayload(overrides: Record<string, unknown> = {}) {
  return {
    name: "Walnut Desk Lamp",
    slug: "walnut-desk-lamp",
    sku: "LAMP-01",
    priceCents: 24_900,
    stock: 5,
    status: "active",
    ...overrides,
  };
}

describe("POST /api/products", () => {
  it("creates a product and records an audit entry", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/products",
      headers: { cookie },
      payload: productPayload(),
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({
      name: "Walnut Desk Lamp",
      sku: "LAMP-01",
      status: "active",
    });

    const audit = await db
      .select()
      .from(auditLog)
      .where(eq(auditLog.action, "product.create"));
    expect(audit).toHaveLength(1);
    expect(audit[0]?.summary).toContain("Walnut Desk Lamp");
  });

  it("rejects duplicates of the sku or slug", async () => {
    await createProduct({ sku: "LAMP-01", slug: "walnut-desk-lamp" });

    const response = await app.inject({
      method: "POST",
      url: "/api/products",
      headers: { cookie },
      payload: productPayload(),
    });

    expect(response.statusCode).toBe(409);
    expect(response.json().error.message).toMatch(/already exists/);
  });

  it("returns validation issues for bad input", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/products",
      headers: { cookie },
      payload: productPayload({ slug: "Not A Slug", priceCents: -5 }),
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.message).toBe("Check the form");
    expect(response.json().error.issues.length).toBeGreaterThan(0);
  });
});

describe("GET /api/products", () => {
  it("filters by search term and status with pagination metadata", async () => {
    await createProduct({ name: "Linen Shirt", status: "active" });
    await createProduct({ name: "Linen Trousers", status: "active" });
    await createProduct({ name: "Linen Draft", status: "draft" });

    const response = await app.inject({
      method: "GET",
      url: "/api/products?q=linen&status=active&pageSize=1",
      headers: { cookie },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      total: 2,
      page: 1,
      pageSize: 1,
      pageCount: 2,
    });
    expect(response.json().items).toHaveLength(1);
  });

  it("returns 404 for an unknown product", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/products/00000000-0000-4000-8000-000000000000",
      headers: { cookie },
    });

    expect(response.statusCode).toBe(404);
  });

  it("lists categories alphabetically", async () => {
    await createCategory({ name: "Zebra" });
    await createCategory({ name: "Audio" });

    const response = await app.inject({
      method: "GET",
      url: "/api/categories",
      headers: { cookie },
    });

    expect(response.statusCode).toBe(200);
    expect(
      response.json().items.map((item: { name: string }) => item.name)
    ).toEqual(["Audio", "Zebra"]);
  });
});

describe("PATCH /api/products/:id", () => {
  it("applies partial updates", async () => {
    const product = await createProduct({ name: "Old name" });

    const response = await app.inject({
      method: "PATCH",
      url: `/api/products/${product.id}`,
      headers: { cookie },
      payload: { name: "New name", stock: 42 },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ name: "New name", stock: 42 });
  });

  it("returns 404 for an unknown product", async () => {
    const response = await app.inject({
      method: "PATCH",
      url: "/api/products/00000000-0000-4000-8000-000000000000",
      headers: { cookie },
      payload: { name: "Ghost" },
    });

    expect(response.statusCode).toBe(404);
  });
});

describe("POST /api/products/:id/archive", () => {
  it("archives instead of deleting", async () => {
    const product = await createProduct({ status: "active" });

    const response = await app.inject({
      method: "POST",
      url: `/api/products/${product.id}/archive`,
      headers: { cookie },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().status).toBe("archived");
  });
});
