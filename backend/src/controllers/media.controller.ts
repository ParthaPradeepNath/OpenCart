import type { Request, Response } from "express";

import { storage } from "../services/storage.service";

/**
 * Public read of a stored object. Keys are content-addressed, so responses can
 * be cached forever. Imaginary fetches originals through this endpoint.
 */
export async function getMediaFile(request: Request, response: Response) {
  const key = decodeURIComponent(request.path.replace(/^\/+/, ""));
  if (!key || key.includes("..")) {
    response.status(404).json({ error: { message: "Not found" } });
    return;
  }

  const object = await storage.get(key);
  if (!object) {
    response.status(404).json({ error: { message: "Not found" } });
    return;
  }

  response
    .set("content-type", object.contentType)
    .set("content-length", String(object.body.length))
    .set("cache-control", "public, max-age=31536000, immutable")
    .send(object.body);
}
