import type { SessionUser } from "@/types/auth";

async function readJson(response: Response) {
  const text = await response.text();
  return text ? JSON.parse(text) : null;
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
