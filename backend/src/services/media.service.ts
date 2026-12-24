import { env } from "../env";

export const IMAGE_WIDTHS = [320, 640, 960, 1280] as const;
export const DEFAULT_IMAGE_WIDTH = 960;
const DEFAULT_QUALITY = 80;

const API_MEDIA_PATH = "/api/media/files";

function trimTrailingSlash(value: string) {
  return value.replace(/\/+$/, "");
}

/** Base the browser can load a raw (untransformed) object from. */
export function publicOrigin() {
  return trimTrailingSlash(env.MEDIA_PUBLIC_ORIGIN ?? API_MEDIA_PATH);
}

/** Base Imaginary fetches originals from. Must be absolute for the image server. */
export function sourceOrigin() {
  return trimTrailingSlash(
    env.MEDIA_SOURCE_ORIGIN ??
      `${trimTrailingSlash(env.BETTER_AUTH_URL)}${API_MEDIA_PATH}`
  );
}

export function rawUrl(key: string): string {
  return `${publicOrigin()}/${key.replace(/^\/+/, "")}`;
}

/**
 * A sized, format-negotiated URL for an object key. Falls back to the raw
 * object when no image server is configured, so the app still works without
 * Imaginary running.
 */
export function mediaUrl(key: string, width: number = DEFAULT_IMAGE_WIDTH) {
  if (!env.MEDIA_ORIGIN) return rawUrl(key);
  const params = new URLSearchParams({
    url: `${sourceOrigin()}/${key.replace(/^\/+/, "")}`,
    width: String(width),
    type: "webp",
    quality: String(DEFAULT_QUALITY),
    stripmeta: "true",
  });
  return `${trimTrailingSlash(env.MEDIA_ORIGIN)}/resize?${params.toString()}`;
}

export function mediaSrcSet(key: string) {
  return IMAGE_WIDTHS.map((width) => `${mediaUrl(key, width)} ${width}w`).join(
    ", "
  );
}

export type ImageFields = {
  imageKey: string | null;
  imageUrl: string | null;
  imageSrcSet: string | null;
};

/**
 * Resolve the image fields for an API payload. Rows that have not been
 * migrated yet still carry a legacy external `image_url`; those keep working
 * until `bun run media:sync` moves them into object storage.
 */
export function imageFields(
  imageKey: string | null | undefined,
  legacyUrl: string | null | undefined = null
): ImageFields {
  if (imageKey) {
    return {
      imageKey,
      imageUrl: mediaUrl(imageKey),
      imageSrcSet: mediaSrcSet(imageKey),
    };
  }
  if (legacyUrl) {
    return { imageKey: null, imageUrl: legacyUrl, imageSrcSet: null };
  }
  return { imageKey: null, imageUrl: null, imageSrcSet: null };
}
