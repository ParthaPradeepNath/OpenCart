import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Request, Response } from "express";

import { auth } from "../auth";
import { BUYER_ROLE } from "../constants/roles";
import type { SessionUser } from "../types/session";

const PUBLIC_PREFIXES = [
  "/api/auth/",
  "/api/health",
  "/api/store/",
  "/api/media/files/",
];
const BUYER_PREFIXES = ["/api/account", "/api/me"];

export function sessionMiddleware() {
  return async (request: Request, response: Response, next: NextFunction) => {
    const url = request.originalUrl;
    if (!url.startsWith("/api/")) return next();
    if (PUBLIC_PREFIXES.some((prefix) => url.startsWith(prefix))) return next();

    try {
      const session = await auth.api.getSession({
        headers: fromNodeHeaders(request.headers),
      });
      if (!session) {
        response.status(401).json({ error: { message: "Not signed in" } });
        return;
      }
      request.sessionUser = session.user as SessionUser;

      const buyerOnly = request.sessionUser.role === BUYER_ROLE;
      if (
        buyerOnly &&
        !BUYER_PREFIXES.some((prefix) => url.startsWith(prefix))
      ) {
        response.status(403).json({
          error: { message: "This account can only use the buyer portal" },
        });
        return;
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}
