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
  cookie = (await signUpAs(app, "owner")).cookie;
});

afterAll(async () => {
  await app.close();
});

describe("GET /api/settings", () => {
  it("returns defaults before anything is saved", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/settings",
      headers: { cookie },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().store).toMatchObject({
      name: "OpenCart Store",
      currency: "INR",
    });
    expect(response.json().taxes).toHaveLength(3);
  });
});

describe("PATCH /api/settings", () => {
  it("merges a store section without dropping other keys", async () => {
    const response = await app.inject({
      method: "PATCH",
      url: "/api/settings",
      headers: { cookie },
      payload: { section: "store", values: { name: "Nila Home" } },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().store).toMatchObject({
      name: "Nila Home",
      currency: "INR",
      guestCheckout: true,
    });
  });

  it("replaces the tax table wholesale", async () => {
    const response = await app.inject({
      method: "PATCH",
      url: "/api/settings",
      headers: { cookie },
      payload: {
        section: "taxes",
        values: [{ region: "India", rate: 18 }],
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().taxes).toEqual([{ region: "India", rate: 18 }]);
  });

  it("rejects malformed payloads", async () => {
    const missingSection = await app.inject({
      method: "PATCH",
      url: "/api/settings",
      headers: { cookie },
      payload: { values: {} },
    });
    expect(missingSection.statusCode).toBe(422);

    const badTaxes = await app.inject({
      method: "PATCH",
      url: "/api/settings",
      headers: { cookie },
      payload: { section: "taxes", values: [{ region: "India", rate: 200 }] },
    });
    expect(badTaxes.statusCode).toBe(422);
  });

  it("keeps support out of settings changes", async () => {
    const support = await signUpAs(app, "support");

    const response = await app.inject({
      method: "PATCH",
      url: "/api/settings",
      headers: { cookie: support.cookie },
      payload: { section: "store", values: { name: "Hijacked" } },
    });

    expect(response.statusCode).toBe(403);
  });
});

describe("team management", () => {
  it("lists team members", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/team",
      headers: { cookie },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().items[0]).toMatchObject({ role: "owner" });
  });

  it("lets the owner promote a teammate", async () => {
    const support = await signUpAs(app, "support");
    const team = await app.inject({
      method: "GET",
      url: "/api/team",
      headers: { cookie },
    });
    const teammate = team
      .json()
      .items.find(
        (member: { email: string }) => member.email === support.email
      );

    const response = await app.inject({
      method: "PATCH",
      url: `/api/team/${teammate.id}`,
      headers: { cookie },
      payload: { role: "admin" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ role: "admin" });
  });

  it("refuses to demote the current owner", async () => {
    const me = await app.inject({
      method: "GET",
      url: "/api/me",
      headers: { cookie },
    });

    const response = await app.inject({
      method: "PATCH",
      url: `/api/team/${me.json().user.id}`,
      headers: { cookie },
      payload: { role: "admin" },
    });

    expect(response.statusCode).toBe(409);
    expect(response.json().error.message).toMatch(/owner role/);
  });

  it("restricts role changes to the owner", async () => {
    const admin = await signUpAs(app, "admin");
    const me = await app.inject({
      method: "GET",
      url: "/api/me",
      headers: { cookie },
    });

    const response = await app.inject({
      method: "PATCH",
      url: `/api/team/${me.json().user.id}`,
      headers: { cookie: admin.cookie },
      payload: { role: "support" },
    });

    expect(response.statusCode).toBe(403);
  });
});

describe("audit and export", () => {
  it("records settings changes in the audit log", async () => {
    await app.inject({
      method: "PATCH",
      url: "/api/settings",
      headers: { cookie },
      payload: { section: "store", values: { name: "Audited" } },
    });

    const response = await app.inject({
      method: "GET",
      url: "/api/audit",
      headers: { cookie },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().items[0]).toMatchObject({
      action: "settings.update",
      entity: "settings",
    });
  });

  it("exports a manifest with entity counts", async () => {
    await createProduct();

    const response = await app.inject({
      method: "GET",
      url: "/api/settings/export",
      headers: { cookie },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().counts).toMatchObject({ products: 1, orders: 0 });
    expect(response.json().settings.store.name).toBe("OpenCart Store");
  });
});
