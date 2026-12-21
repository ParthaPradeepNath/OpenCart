import type { SessionUser } from "@/types/auth";

async function readJson(response: Response) {
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export async function signIn(
  email: string,
  password: string
): Promise<SessionUser> {
  const response = await fetch("/api/auth/sign-in/email", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const body = await readJson(response);
  if (!response.ok) {
    throw new Error(
      body?.message ??
        body?.error?.message ??
        "Those details don’t match an account"
    );
  }
  return body.user as SessionUser;
}

export async function signOut() {
  await fetch("/api/auth/sign-out", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: "{}",
  }).catch(() => undefined);
  window.location.assign("/login");
}

export async function currentUser(): Promise<SessionUser | null> {
  const response = await fetch("/api/me", { credentials: "include" });
  if (!response.ok) return null;
  const body = await readJson(response);
  return (body?.user as SessionUser) ?? null;
}
