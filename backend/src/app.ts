import { fromNodeHeaders } from "better-auth/node";
import cookieParser from "cookie-parser";
import cors from "cors";
import { sql } from "drizzle-orm";
import express, { type Express } from "express";
import { ZodError } from "zod";

import { auth } from "./auth";
import { appConfig } from "./config/app";
import { db } from "./db/client";
import { logger } from "./lib/logger";
import { sessionMiddleware } from "./middleware/session";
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

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export async function buildApp() {
  const app: Express = express();

  app.set("trust proxy", appConfig.trustProxy);
  app.use(cors({ origin: appConfig.corsOrigins, credentials: true }));
  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.raw({ type: IMAGE_TYPES, limit: "5mb" }));
  app.use(sessionMiddleware());

  app.use(async (request, response, next) => {
    if (!request.path.startsWith("/api/auth")) return next();
    try {
      const url = new URL(
        request.originalUrl,
        `http://${request.headers.host ?? "localhost:4000"}`
      );
      const body =
        request.body === undefined ||
        (Buffer.isBuffer(request.body) && request.body.length === 0)
          ? undefined
          : Buffer.isBuffer(request.body)
            ? request.body.toString()
            : typeof request.body === "string"
              ? request.body
              : JSON.stringify(request.body);

      const authRequest = new Request(url.toString(), {
        method: request.method,
        headers: fromNodeHeaders(request.headers),
        ...(body ? { body } : {}),
      });

      const authResponse = await auth.handler(authRequest);

      response.status(authResponse.status);
      const cookies = authResponse.headers.getSetCookie();
      if (cookies.length > 0) response.setHeader("set-cookie", cookies);
      authResponse.headers.forEach((value, key) => {
        if (key.toLowerCase() === "set-cookie") return;
        response.setHeader(key, value);
      });
      const text = await authResponse.text();
      response.send(text || undefined);
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/health", async (_request, response) => {
    await db.execute(sql`select 1`);
    response.json({ status: "ok", uptime: process.uptime() });
  });

  app.get("/sitemap.xml", async (_request, response) => {
    response
      .type("application/xml")
      .set("cache-control", "public, max-age=3600")
      .send(await sitemapXml());
  });

  app.get("/robots.txt", (_request, response) => {
    response
      .type("text/plain")
      .set("cache-control", "public, max-age=3600")
      .send(robotsTxt());
  });

  app.get("/api/me", (request, response) => {
    response.json({ user: request.sessionUser });
  });

  for (const router of [
    dashboardRoutes,
    productRoutes,
    orderRoutes,
    customerRoutes,
    discountRoutes,
    financeRoutes,
    analyticsRoutes,
    contentRoutes,
    settingsRoutes,
    aiRoutes,
    mediaRoutes,
    accountRoutes,
    storeRoutes,
  ]) {
    app.use("/api", router);
  }

  app.use("/api", (_request, response) => {
    response.status(404).json({ error: { message: "Not found" } });
  });

  app.use(
    (
      error: unknown,
      _request: express.Request,
      response: express.Response,
      _next: express.NextFunction
    ) => {
      if (error instanceof ZodError)
        return response.status(422).json({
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
        return response
          .status(422)
          .json({ error: { message: "That identifier isn’t valid" } });

      const failure = error as { statusCode?: number; message?: string };
      const status = failure.statusCode ?? 500;
      if (status >= 500) logger.error({ err: error }, "request failed");
      return response.status(status).json({
        error: {
          message:
            status >= 500
              ? "Something went wrong"
              : (failure.message ?? "Request failed"),
        },
      });
    }
  );

  return app;
}
