import type { FastifyReply, FastifyRequest } from "fastify";

import { ROLE_RANK } from "../constants/roles";

export function requireRole(
  request: FastifyRequest,
  reply: FastifyReply,
  allowed: string[]
): boolean {
  const role = request.sessionUser?.role ?? "support";
  if (allowed.includes(role)) return true;
  void reply
    .code(403)
    .send({
      error: { message: `Your role (${role}) can't perform this action` },
    });
  return false;
}

export function atLeast(
  request: FastifyRequest,
  minimum: "support" | "admin" | "owner"
): boolean {
  const rank = ROLE_RANK[request.sessionUser?.role ?? "support"] ?? 0;
  return rank >= (ROLE_RANK[minimum] ?? 0);
}

export function requireStaff(
  request: FastifyRequest,
  reply: FastifyReply
): boolean {
  if (request.sessionUser && request.sessionUser.role !== "customer")
    return true;
  void reply.code(403).send({ error: { message: "Staff access required" } });
  return false;
}
