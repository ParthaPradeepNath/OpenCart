import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import { fromNodeHeaders } from "better-auth/node";
import { sql } from "drizzle-orm";
import Fastify from "fastify";
import { ZodError } from "zod";

import { auth } from "./auth";
import { appConfig } from "./config/app";
import { db } from "./db/client";
import { env } from "./env";
import { registerSessionMiddleware } from "./middleware/session";
import { accountRoutes } from "./routes/account";
import { aiRoutes } from "./routes/ai";
import { analyticsRoutes } from "./routes/analytics";
import { contentRoutes } from "./routes/content";
import { customersRoutes as customerRoutes } from "./routes/customers";
import { dashboardRoutes } from "./routes/dashboard";
import { discountsRoutes as discountRoutes } from "./routes/discounts";
import { financesRoutes as financeRoutes } from "./routes/finances";
import { mediaRoutes } from "./routes/media";
import { ordersRoutes as orderRoutes } from "./routes/orders";
import { productsRoutes as productRoutes } from "./routes/products";
import { settingsRoutes } from "./routes/settings";
import { storeRoutes } from "./routes/store";
import { robotsTxt, sitemapXml } from "./services/seo.service";

export async function buildApp() {
  const app = Fastify({
    logger: {
      level: env.NODE_ENV === "development" ? "info" : "warn",
      transport: env.NODE_ENV === "development" ? undefined : undefined,
    },
    trustProxy: appConfig.trustProxy,
  });

  await app.register(cookie);

  app.addContentTypeParser(
    ["image/jpeg", "image/png", "image/webp", "image/avif"],
    { parseAs: "buffer", bodyLimit: 5 * 1024 * 1024 },
    (_request, body, done) => done(null, body)
  );
  await app.register(cors, {
    origin: appConfig.corsOrigins,
    credentials: true,
  });

  app.route({
    method: ["GET", "POST"],
    url: "/api/auth/*",
    async handler(request, reply) {
      const url = new URL(
        request.url,
        `http://${request.headers.host ?? "localhost:4000"}`
      );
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

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError)
      return reply.code(422).send({
        error: { message: "Check the request", issues: error.issues },
      });

    let cause: unknown = error;
    let code: string | undefined;
    for (let depth = 0; depth < 5 && cause; depth += 1) {
      const candidate = cause as { code?: string; cause?: unknown };
      if (typeof candidate.code === "string") {
        code = candidate.code;
        break;
      }
      cause = candidate.cause;
    }
    if (code === "22P02")
      return reply
        .code(422)
        .send({ error: { message: "That identifier isn’t valid" } });

    const failure = error as { statusCode?: number; message?: string };
    const status = failure.statusCode ?? 500;
    if (status >= 500) request.log.error({ err: error }, "request failed");
    return reply.code(status).send({
      error: {
        message:
          status >= 500
            ? "Something went wrong"
            : (failure.message ?? "Request failed"),
      },
    });
  });

  app.get("/api/health", async () => {
    await db.execute(sql`select 1`);
    return { status: "ok", uptime: process.uptime() };
  });

  app.get("/sitemap.xml", async (_request, reply) =>
    reply
      .type("application/xml")
      .header("cache-control", "public, max-age=3600")
      .send(await sitemapXml())
  );

  app.get("/robots.txt", async (_request, reply) =>
    reply
      .type("text/plain")
      .header("cache-control", "public, max-age=3600")
      .send(robotsTxt())
  );

  registerSessionMiddleware(app);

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
  app.register(mediaRoutes, { prefix: "/api" });
  app.register(accountRoutes, { prefix: "/api" });
  app.register(storeRoutes, { prefix: "/api" });

  return app;
}
