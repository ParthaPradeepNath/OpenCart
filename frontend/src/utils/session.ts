import type { SessionUser } from "@/types/auth";

export function isStaff(user: SessionUser | null | undefined): boolean {
  return Boolean(user && user.role !== "customer");
}
