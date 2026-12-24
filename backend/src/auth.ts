import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import { db } from "./db/client";
import { env } from "./env";
import { passwordResetMail } from "./services/email-templates";
import { sendMail } from "./services/mail.service";

export const BUYER_ROLE = "customer";

const SIGNUP_ROLES: Record<string, string> = {
  seller: "owner",
  buyer: BUYER_ROLE,
};

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg" }),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  basePath: "/api/auth",
  trustedOrigins: [
    env.ADMIN_ORIGIN,
    env.BETTER_AUTH_URL,
    ...(env.NODE_ENV === "development"
      ? [
          "http://localhost:5173",
          "http://127.0.0.1:5173",
          "http://localhost:4173",
          "http://127.0.0.1:4173",
        ]
      : []),
  ],
  session: {
    expiresIn: 60 * 60 * 8,
    updateAge: 60 * 60,
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: true,
    sendResetPassword: async ({ user, url }) => {
      await sendMail({
        to: user.email,
        ...passwordResetMail(user.name ?? "", url),
      });
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: BUYER_ROLE,
        input: true,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (newUser) => {
          const requested =
            typeof newUser.role === "string" ? newUser.role.toLowerCase() : "";
          return {
            data: { ...newUser, role: SIGNUP_ROLES[requested] ?? BUYER_ROLE },
          };
        },
      },
    },
  },
  advanced: {
    cookiePrefix: "opencart",
    defaultCookieAttributes: {
      sameSite: "lax",
      httpOnly: true,
      secure: env.COOKIE_SECURE
        ? env.COOKIE_SECURE === "true"
        : env.NODE_ENV === "production",
    },
  },
});

export type Session = typeof auth.$Infer.Session;
