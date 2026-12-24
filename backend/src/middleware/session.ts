import { fromNodeHeaders } from "better-auth/node";
import type { FastifyInstance } from "fastify";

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

export function registerSessionMiddleware(app: FastifyInstance) {
  app.addHook("onRequest", async (request, reply) => {
    const url = request.url;
    if (!url.startsWith("/api/")) return;
    if (PUBLIC_PREFIXES.some((prefix) => url.startsWith(prefix))) return;

    const session = await auth.api.getSession({
      headers: fromNodeHeaders(request.headers),
    });
    if (!session) {
      return reply.code(401).send({ error: { message: "Not signed in" } });
    }
    request.sessionUser = session.user as SessionUser;

    const buyerOnly = request.sessionUser.role === BUYER_ROLE;
    if (buyerOnly && !BUYER_PREFIXES.some((prefix) => url.startsWith(prefix))) {
      return reply.code(403).send({
        error: { message: "This account can only use the buyer portal" },
      });
    }
  });
}
