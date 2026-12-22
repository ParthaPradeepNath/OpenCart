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

describe("test harness", () => {
  it("serves health with a live database", async () => {
    const response = await app.inject({ method: "GET", url: "/api/health" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ status: "ok" });
  });

  it("rejects unauthenticated admin requests", async () => {
    const response = await app.inject({ method: "GET", url: "/api/products" });

    expect(response.statusCode).toBe(401);
    expect(response.json().error.message).toBe("Not signed in");
  });

  it("lets a signed-in owner read the catalog", async () => {
    const { cookie } = await signUpAs(app, "owner");

    const response = await app.inject({
      method: "GET",
      url: "/api/products",
      headers: { cookie },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ items: [], total: 0, page: 1 });
  });
});
