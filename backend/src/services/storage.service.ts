import { AwsClient } from "aws4fetch";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { env } from "../env";

export type StoredObject = {
  body: Buffer;
  contentType: string;
};

export type Storage = {
  driver: "s3" | "fs";
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  get(key: string): Promise<StoredObject | null>;
  delete(key: string): Promise<void>;
};

const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
};

export function contentTypeFor(key: string) {
  const ext = key.split(".").pop()?.toLowerCase() ?? "";
  return CONTENT_TYPES[ext] ?? "application/octet-stream";
}

const s3Config = {
  endpoint: env.MEDIA_S3_ENDPOINT,
  bucket: env.MEDIA_S3_BUCKET,
  accessKeyId: env.MEDIA_S3_ACCESS_KEY_ID,
  secretAccessKey: env.MEDIA_S3_SECRET_ACCESS_KEY,
  region: env.MEDIA_S3_REGION,
};

const usesS3 = Boolean(
  s3Config.endpoint &&
  s3Config.bucket &&
  s3Config.accessKeyId &&
  s3Config.secretAccessKey
);

const localRoot = resolve(
  fileURLToPath(new URL("../../", import.meta.url)),
  env.MEDIA_DIR
);

function localPath(key: string) {
  const safe = key.replace(/^\/+/, "");
  if (safe.split("/").some((part) => part === ".." || part === "")) {
    throw new Error("Invalid media key");
  }
  return join(localRoot, safe);
}

function createFsStorage(): Storage {
  return {
    driver: "fs",
    async put(key, body) {
      const target = localPath(key);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, body);
    },
    async get(key) {
      try {
        const body = await readFile(localPath(key));
        return { body, contentType: contentTypeFor(key) };
      } catch {
        return null;
      }
    },
    async delete(key) {
      await rm(localPath(key), { force: true });
    },
  };
}

function createS3Storage(): Storage {
  const endpoint = (s3Config.endpoint ?? "").replace(/\/+$/, "");
  const client = new AwsClient({
    accessKeyId: s3Config.accessKeyId ?? "",
    secretAccessKey: s3Config.secretAccessKey ?? "",
    service: "s3",
    region: s3Config.region,
  });
  const objectUrl = (key: string) =>
    `${endpoint}/${s3Config.bucket}/${key.replace(/^\/+/, "")}`;

  return {
    driver: "s3",
    async put(key, body, contentType) {
      const response = await client.fetch(objectUrl(key), {
        method: "PUT",
        body: new Uint8Array(body),
        headers: { "content-type": contentType },
      });
      if (!response.ok) {
        throw new Error(`Object storage PUT failed (${response.status})`);
      }
    },
    async get(key) {
      const response = await client.fetch(objectUrl(key));
      if (response.status === 404) return null;
      if (!response.ok) {
        throw new Error(`Object storage GET failed (${response.status})`);
      }
      return {
        body: Buffer.from(await response.arrayBuffer()),
        contentType:
          response.headers.get("content-type") ?? contentTypeFor(key),
      };
    },
    async delete(key) {
      const response = await client.fetch(objectUrl(key), { method: "DELETE" });
      if (!response.ok && response.status !== 404) {
        throw new Error(`Object storage DELETE failed (${response.status})`);
      }
    },
  };
}

export const storage: Storage = usesS3 ? createS3Storage() : createFsStorage();
