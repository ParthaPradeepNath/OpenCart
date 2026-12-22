import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { db } from "../../src/db/client";
import { products } from "../../src/db/schema";
import { makeApp, type TestApp } from "../helpers/app";
import { signUpAs } from "../helpers/auth";
import { ensureTestDb, resetDb } from "../helpers/db";
import {
  addOrderItem,
  createCustomer,
  createOrder,
  createProduct,
} from "../helpers/factories";

let app: TestApp;

beforeAll(async () => {
  await ensureTestDb();
  app = await makeApp();
});

beforeEach(resetDb);

afterAll(async () => {
  await app.close();
});

async function productRating(productId: string) {
  const [row] = await db
    .select({ rating: products.rating })
    .from(products)
    .where(eq(products.id, productId));
  return row?.rating;
}

describe("product reviews", () => {
  it("stores a review and updates the product rating", async () => {
    const product = await createProduct();
    const buyer = await signUpAs(app, "customer");

    const response = await app.inject({
      method: "POST",
      url: "/api/account/reviews",
      headers: { cookie: buyer.cookie },
      payload: {
        productId: product.id,
        rating: 5,
        title: "Lovely",
        body: "Sounds great.",
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().review).toMatchObject({
      rating: 5,
      title: "Lovely",
      verified: false,
    });
    expect(response.json().rating).toBe(5);
    expect(await productRating(product.id)).toBe(5);
  });

  it("averages multiple reviews and updates on rewrite", async () => {
    const product = await createProduct();
    const first = await signUpAs(app, "customer");
    const second = await signUpAs(app, "customer");

    await app.inject({
      method: "POST",
      url: "/api/account/reviews",
      headers: { cookie: first.cookie },
      payload: { productId: product.id, rating: 5 },
    });
    await app.inject({
      method: "POST",
      url: "/api/account/reviews",
      headers: { cookie: second.cookie },
      payload: { productId: product.id, rating: 3 },
    });

    const rewritten = await app.inject({
      method: "POST",
      url: "/api/account/reviews",
      headers: { cookie: second.cookie },
      payload: { productId: product.id, rating: 1 },
    });

    expect(rewritten.json().rating).toBe(3);
    const list = await app.inject({
      method: "GET",
      url: `/api/store/products/${product.slug}/reviews`,
    });
    expect(list.json().summary).toMatchObject({ average: 3, count: 2 });
  });

  it("publishes the review list with masked author names", async () => {
    const product = await createProduct();
    const buyer = await signUpAs(app, "customer");
    await app.inject({
      method: "PATCH",
      url: "/api/account",
      headers: { cookie: buyer.cookie },
      payload: { name: "Asha Rao" },
    });
    await app.inject({
      method: "POST",
      url: "/api/account/reviews",
      headers: { cookie: buyer.cookie },
      payload: { productId: product.id, rating: 4, body: "Solid." },
    });

    const list = await app.inject({
      method: "GET",
      url: `/api/store/products/${product.slug}/reviews`,
    });

    expect(list.statusCode).toBe(200);
    expect(list.json().items[0].author).toBe("Asha R.");
    expect(list.json().summary.breakdown).toEqual([
      { rating: 5, count: 0 },
      { rating: 4, count: 1 },
      { rating: 3, count: 0 },
      { rating: 2, count: 0 },
      { rating: 1, count: 0 },
    ]);
  });

  it("marks reviews from real buyers as verified", async () => {
    const product = await createProduct();
    const buyer = await signUpAs(app, "customer");
    const account = await app.inject({
      method: "GET",
      url: "/api/account",
      headers: { cookie: buyer.cookie },
    });
    const customerId = account.json().customer.id;
    const order = await createOrder({
      customerId,
      status: "delivered",
      paymentStatus: "paid",
    });
    await addOrderItem(order.id, { productId: product.id });

    const response = await app.inject({
      method: "POST",
      url: "/api/account/reviews",
      headers: { cookie: buyer.cookie },
      payload: { productId: product.id, rating: 5 },
    });

    expect(response.json().review.verified).toBe(true);
  });

  it("rejects duplicate-free invalid input and unknown products", async () => {
    const product = await createProduct();
    const buyer = await signUpAs(app, "customer");

    const badRating = await app.inject({
      method: "POST",
      url: "/api/account/reviews",
      headers: { cookie: buyer.cookie },
      payload: { productId: product.id, rating: 6 },
    });
    expect(badRating.statusCode).toBe(422);

    const missingProduct = await app.inject({
      method: "POST",
      url: "/api/account/reviews",
      headers: { cookie: buyer.cookie },
      payload: {
        productId: "00000000-0000-4000-8000-000000000000",
        rating: 4,
      },
    });
    expect(missingProduct.statusCode).toBe(404);
  });

  it("requires a signed-in reviewer", async () => {
    const product = await createProduct();

    const response = await app.inject({
      method: "POST",
      url: "/api/account/reviews",
      payload: { productId: product.id, rating: 4 },
    });

    expect(response.statusCode).toBe(401);
  });

  it("returns 404 for reviews on inactive products", async () => {
    const product = await createProduct({ status: "draft" });

    const response = await app.inject({
      method: "GET",
      url: `/api/store/products/${product.slug}/reviews`,
    });

    expect(response.statusCode).toBe(404);
  });

  it("aggregates nothing for a product without reviews", async () => {
    const product = await createProduct();

    const response = await app.inject({
      method: "GET",
      url: `/api/store/products/${product.slug}/reviews`,
    });

    expect(response.json().summary).toMatchObject({ average: 0, count: 0 });
    expect(response.json().items).toEqual([]);
  });
});
