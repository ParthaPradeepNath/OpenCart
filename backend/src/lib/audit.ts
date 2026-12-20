import type { FastifyRequest } from "fastify";
import { db } from "../db/client";
import { auditLog } from "../db/schema";

type AuditInput = {
  action: string;
  entity: string;
  entityId?: string | null;
  summary: string;
  payload?: Record<string, unknown>;
};

export async function recordAudit(request: FastifyRequest, input: AuditInput) {
  try {
    await db.insert(auditLog).values({
      actorId: request.sessionUser?.id ?? null,
      actorName: request.sessionUser?.name ?? null,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId ?? null,
      summary: input.summary,
      payload: input.payload ?? null,
    });
  } catch (error) {
    request.log.warn({ err: error }, "audit write failed");
  }
}
