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
  cookie = (await signUpAs(app, "customer")).cookie;
});

afterAll(async () => {
  await app.close();
});

function address(overrides: Record<string, unknown> = {}) {
  return {
    label: "Home",
    line1: "12 MG Road",
    city: "Bengaluru",
    region: "Karnataka",
    postalCode: "560001",
    ...overrides,
  };
}

describe("saved addresses", () => {
  it("creates an address and lists it", async () => {
    const created = await app.inject({
      method: "POST",
      url: "/api/account/addresses",
      headers: { cookie },
      payload: address({ isDefault: true }),
    });

    expect(created.statusCode).toBe(201);
    expect(created.json().items).toHaveLength(1);
    expect(created.json().items[0]).toMatchObject({
      label: "Home",
      country: "India",
      isDefault: true,
    });
  });

  it("moves the default flag to the newest default", async () => {
    await app.inject({
      method: "POST",
      url: "/api/account/addresses",
      headers: { cookie },
      payload: address({ isDefault: true }),
    });
    const second = await app.inject({
      method: "POST",
      url: "/api/account/addresses",
      headers: { cookie },
      payload: address({
        label: "Work",
        line1: "48 Church Street",
        isDefault: true,
      }),
    });

    const defaults = second
      .json()
      .items.filter((item: { isDefault: boolean }) => item.isDefault);
    expect(defaults).toHaveLength(1);
    expect(defaults[0].label).toBe("Work");
  });

  it("updates and deletes an address", async () => {
    const created = await app.inject({
      method: "POST",
      url: "/api/account/addresses",
      headers: { cookie },
      payload: address(),
    });
    const id = created.json().items[0].id;

    const updated = await app.inject({
      method: "PATCH",
      url: `/api/account/addresses/${id}`,
      headers: { cookie },
      payload: { city: "Mysuru", postalCode: "570001" },
    });
    expect(updated.statusCode).toBe(200);
    expect(updated.json().items[0]).toMatchObject({
      city: "Mysuru",
      postalCode: "570001",
      line1: "12 MG Road",
    });

    const removed = await app.inject({
      method: "DELETE",
      url: `/api/account/addresses/${id}`,
      headers: { cookie },
    });
    expect(removed.statusCode).toBe(200);
    expect(removed.json().items).toEqual([]);
  });

  it("rejects invalid addresses", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/account/addresses",
      headers: { cookie },
      payload: address({ line1: "12" }),
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.message).toMatch(/street address/);
  });

  it("keeps buyers out of each other's address books", async () => {
    const created = await app.inject({
      method: "POST",
      url: "/api/account/addresses",
      headers: { cookie },
      payload: address(),
    });
    const id = created.json().items[0].id;

    const other = await signUpAs(app, "customer");
    const response = await app.inject({
      method: "PATCH",
      url: `/api/account/addresses/${id}`,
      headers: { cookie: other.cookie },
      payload: { city: "Chennai" },
    });

    expect(response.statusCode).toBe(404);
  });

  it("requires a session", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/account/addresses",
    });

    expect(response.statusCode).toBe(401);
  });
});
