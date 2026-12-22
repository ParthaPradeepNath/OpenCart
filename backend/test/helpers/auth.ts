import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";

import { db } from "../../src/db/client";
import { user } from "../../src/db/schema";
import type { TestApp } from "./app";

const PASSWORD = "test-password-1234";

const SIGNUP_ROLE: Record<string, string> = {
  owner: "seller",
  customer: "buyer",
};

function cookieFrom(response: { headers: Record<string, unknown> }): string {
  const raw = response.headers["set-cookie"];
  const list = Array.isArray(raw) ? raw : raw ? [String(raw)] : [];
  return list
    .map((cookie) => String(cookie).split(";")[0])
    .filter(Boolean)
    .join("; ");
}

async function signUp(app: TestApp, email: string, role: string) {
  const response = await app.inject({
    method: "POST",
    url: "/api/auth/sign-up/email",
    payload: { email, password: PASSWORD, name: email.split("@")[0], role },
  });
  if (response.statusCode !== 200)
    throw new Error(
      `Sign-up failed (${response.statusCode}): ${response.body}`
    );
  return cookieFrom(response);
}

async function signIn(app: TestApp, email: string) {
  const response = await app.inject({
    method: "POST",
    url: "/api/auth/sign-in/email",
    payload: { email, password: PASSWORD },
  });
  if (response.statusCode !== 200)
    throw new Error(
      `Sign-in failed (${response.statusCode}): ${response.body}`
    );
  return cookieFrom(response);
}

export async function signUpAs(app: TestApp, role = "owner") {
  const email = `${role}-${randomUUID()}@test.local`;
  const cookie = await signUp(app, email, SIGNUP_ROLE[role] ?? "seller");
  if (role === "owner" || role === "customer") return { email, cookie };

  await db.update(user).set({ role }).where(eq(user.email, email));
  return { email, cookie: await signIn(app, email) };
}
