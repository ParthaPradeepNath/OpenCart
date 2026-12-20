import { createAuthClient } from "better-auth/react";

export type AdminRole = "owner" | "admin" | "support";

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: AdminRole;
};

export const authClient = createAuthClient({
  basePath: "/api/auth",
});

export const { signIn, signOut, useSession } = authClient;
