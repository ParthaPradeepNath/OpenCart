import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";

import { type AdminRole, useSession } from "@/services/auth-client";

const RANK: Record<AdminRole, number> = { support: 1, admin: 2, owner: 3 };

export function useRole(): AdminRole {
  const { data } = useSession();
  return ((data?.user as { role?: AdminRole } | undefined)?.role ??
    "support") as AdminRole;
}

export function can(role: AdminRole, minimum: AdminRole) {
  return RANK[role] >= RANK[minimum];
}

export function RoleGate({
  minimum,
  children,
}: {
  minimum: AdminRole;
  children: ReactNode;
}) {
  const role = useRole();
  if (!can(role, minimum)) return <Navigate to="/admin" replace />;
  return <>{children}</>;
}
