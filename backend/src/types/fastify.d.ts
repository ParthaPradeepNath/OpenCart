import type { SessionUser } from "./session";

declare module "fastify" {
  interface FastifyRequest {
    sessionUser?: SessionUser;
  }
}
