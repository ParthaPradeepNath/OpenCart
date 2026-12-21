import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export type AdminRole = "owner" | "admin" | "support";
export type AccountRole = AdminRole | "customer";
export type SignupRole = "seller" | "buyer";

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: AccountRole;
};

export const authClient = createAuthClient({
  basePath: "/api/auth",
  plugins: [
    inferAdditionalFields({ user: { role: { type: "string", input: true } } }),
  ],
});

export const { signIn, signUp, signOut, useSession } = authClient;

export function isBuyer(role: string | null | undefined): boolean {
  return role === "customer";
}
