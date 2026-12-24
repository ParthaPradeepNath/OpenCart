import { createHash } from "node:crypto";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export type ImageType = {
  ext: "jpg" | "png" | "webp" | "avif";
  contentType: string;
};

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

/** Identify an image by its magic bytes; the declared content-type is not trusted. */
export function detectImage(body: Buffer): ImageType | null {
  if (
    body.length >= 3 &&
    body[0] === 0xff &&
    body[1] === 0xd8 &&
    body[2] === 0xff
  ) {
    return { ext: "jpg", contentType: "image/jpeg" };
  }
  if (body.length >= 8 && body.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return { ext: "png", contentType: "image/png" };
  }
  if (
    body.length >= 12 &&
    body.subarray(0, 4).toString("ascii") === "RIFF" &&
    body.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: "webp", contentType: "image/webp" };
  }
  if (
    body.length >= 12 &&
    body.subarray(4, 8).toString("ascii") === "ftyp" &&
    ["avif", "avis"].includes(body.subarray(8, 12).toString("ascii"))
  ) {
    return { ext: "avif", contentType: "image/avif" };
  }
  return null;
}

export function keySegment(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Object key for an uploaded image: prefix/<slug>-<hash>.<ext>. */
export function objectKey(
  prefix: string,
  base: string,
  body: Buffer,
  ext: string
) {
  const hash = createHash("sha256").update(body).digest("hex").slice(0, 10);
  return `${prefix}/${keySegment(base)}-${hash}.${ext}`;
}
