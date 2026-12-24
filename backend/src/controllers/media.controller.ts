import type { FastifyReply, FastifyRequest } from "fastify";

import { storage } from "../services/storage.service";

/**
 * Public read of a stored object. Keys are content-addressed, so responses can
 * be cached forever. Imaginary fetches originals through this endpoint.
 */
export async function getMediaFile(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const key = (request.params as { "*": string })["*"] ?? "";
  if (!key || key.includes("..")) {
    return reply.code(404).send({ error: { message: "Not found" } });
  }

  const object = await storage.get(key);
  if (!object) {
    return reply.code(404).send({ error: { message: "Not found" } });
  }

  return reply
    .header("content-type", object.contentType)
    .header("content-length", String(object.body.length))
    .header("cache-control", "public, max-age=31536000, immutable")
    .send(object.body);
}
