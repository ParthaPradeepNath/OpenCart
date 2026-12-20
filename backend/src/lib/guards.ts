import type { FastifyReply, FastifyRequest } from "fastify";

const RANK: Record<string, number> = { support: 1, admin: 2, owner: 3 };

export function requireRole(request: FastifyRequest, reply: FastifyReply, allowed: string[]): boolean {
  const role = request.sessionUser?.role ?? "support";
  if (allowed.includes(role)) return true;
  void reply.code(403).send({ error: { message: `Your role (${role}) can't perform this action` } });
  return false;
}

export function atLeast(request: FastifyRequest, minimum: "support" | "admin" | "owner"): boolean {
  const rank = RANK[request.sessionUser?.role ?? "support"] ?? 0;
  return rank >= (RANK[minimum] ?? 0);
}
