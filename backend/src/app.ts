import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import { sql } from "drizzle-orm";
import Fastify from "fastify";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "./auth";
import { db } from "./db/client";
import { env } from "./env";
import { accountRoutes } from "./routes/account";
import { aiRoutes } from "./routes/ai";
import { analyticsRoutes } from "./routes/analytics";
import { contentRoutes } from "./routes/content";
import { customerRoutes } from "./routes/customers";
import { dashboardRoutes } from "./routes/dashboard";
import { discountRoutes } from "./routes/discounts";
import { financeRoutes } from "./routes/finances";
import { settingsRoutes } from "./routes/settings";
import { orderRoutes } from "./routes/orders";
import { storeRoutes } from "./routes/store";
import { productRoutes } from "./routes/products";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: string;
};

declare module "fastify" {
  interface FastifyRequest {
    sessionUser?: SessionUser;
  }
}

export async function buildApp() {
  const app = Fastify({
    logger: {
      level: env.NODE_ENV === "development" ? "info" : "warn",
      transport: env.NODE_ENV === "development" ? undefined : undefined,
    },
    trustProxy: true,
  });

  await app.register(cookie);
  await app.register(cors, {
    origin: [env.ADMIN_ORIGIN],
    credentials: true,
  });

  app.route({
    method: ["GET", "POST"],
    url: "/api/auth/*",
    async handler(request, reply) {
      const url = new URL(request.url, `http://${request.headers.host ?? "localhost:4000"}`);
      const body =
        request.body === undefined
          ? undefined
          : typeof request.body === "string"
            ? request.body
            : JSON.stringify(request.body);

      const authRequest = new Request(url.toString(), {
        method: request.method,
        headers: fromNodeHeaders(request.headers),
        ...(body ? { body } : {}),
      });

      const response = await auth.handler(authRequest);

      reply.status(response.status);
      const cookies = response.headers.getSetCookie();
      if (cookies.length > 0) reply.header("set-cookie", cookies);
      response.headers.forEach((value, key) => {
        if (key.toLowerCase() === "set-cookie") return;
        reply.header(key, value);
      });
      const text = await response.text();
      return reply.send(text ? text : null);
    },
  });

  app.get("/api/health", async () => {
    await db.execute(sql`select 1`);
    return { status: "ok", uptime: process.uptime() };
  });

  app.addHook("onRequest", async (request, reply) => {
    const url = request.url;
    if (!url.startsWith("/api/")) return;
    if (url.startsWith("/api/auth/") || url.startsWith("/api/health") || url.startsWith("/api/store/")) return;

    const session = await auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
    if (!session) {
      return reply.code(401).send({ error: { message: "Not signed in" } });
    }
    request.sessionUser = session.user as SessionUser;

    const buyerOnly = request.sessionUser.role === "customer";
    const allowedForBuyers = url.startsWith("/api/account") || url.startsWith("/api/me");
    if (buyerOnly && !allowedForBuyers) {
      return reply.code(403).send({ error: { message: "This account can only use the buyer portal" } });
    }
  });

  app.get("/api/me", async (request) => {
    return { user: request.sessionUser };
  });

  app.register(dashboardRoutes, { prefix: "/api" });
  app.register(productRoutes, { prefix: "/api" });
  app.register(orderRoutes, { prefix: "/api" });
  app.register(customerRoutes, { prefix: "/api" });
  app.register(discountRoutes, { prefix: "/api" });
  app.register(financeRoutes, { prefix: "/api" });
  app.register(analyticsRoutes, { prefix: "/api" });
  app.register(contentRoutes, { prefix: "/api" });
  app.register(settingsRoutes, { prefix: "/api" });
  app.register(aiRoutes, { prefix: "/api" });
  app.register(accountRoutes, { prefix: "/api" });
  app.register(storeRoutes, { prefix: "/api" });

  return app;
}
