import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import { sql } from "drizzle-orm";
import Fastify from "fastify";
import { fromNodeHeaders, toNodeHandler } from "better-auth/node";
import { auth } from "./auth";
import { db } from "./db/client";
import { env } from "./env";
import { dashboardRoutes } from "./routes/dashboard";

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
    handler: (request, reply) => {
      reply.hijack();
      void toNodeHandler(auth)(request.raw, reply.raw);
    },
  });

  app.get("/api/health", async () => {
    await db.execute(sql`select 1`);
    return { status: "ok", uptime: process.uptime() };
  });

  app.addHook("onRequest", async (request, reply) => {
    const url = request.url;
    if (!url.startsWith("/api/")) return;
    if (url.startsWith("/api/auth/") || url.startsWith("/api/health")) return;

    const session = await auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
    if (!session) {
      return reply.code(401).send({ error: { message: "Not signed in" } });
    }
    request.sessionUser = session.user as SessionUser;
  });

  app.get("/api/me", async (request) => {
    return { user: request.sessionUser };
  });

  app.register(dashboardRoutes, { prefix: "/api" });

  return app;
}
