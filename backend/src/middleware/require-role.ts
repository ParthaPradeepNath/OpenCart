import type { FastifyReply, FastifyRequest } from "fastify";

export function requireRole(
  request: FastifyRequest,
  reply: FastifyReply,
  allowed: string[]
): boolean {
  const role = request.sessionUser?.role ?? "support";
  if (allowed.includes(role)) return true;
  void reply.code(403).send({
    error: { message: `Your role (${role}) can't perform this action` },
  });
  return false;
}
