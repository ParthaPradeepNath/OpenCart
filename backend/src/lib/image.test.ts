import { describe, expect, it } from "vitest";

import { detectImage, keySegment, objectKey } from "./image";

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0]);
const WEBP = Buffer.concat([
  Buffer.from("RIFF"),
  Buffer.from([0, 0, 0, 0]),
  Buffer.from("WEBP"),
]);
const AVIF = Buffer.concat([
  Buffer.from([0, 0, 0, 0x18]),
  Buffer.from("ftypavif"),
]);

describe("detectImage", () => {
  it("identifies the supported formats by magic bytes", () => {
    expect(detectImage(PNG)?.ext).toBe("png");
    expect(detectImage(JPEG)?.ext).toBe("jpg");
    expect(detectImage(WEBP)?.ext).toBe("webp");
    expect(detectImage(AVIF)?.ext).toBe("avif");
  });

  it("rejects anything else, whatever the declared content type", () => {
    expect(detectImage(Buffer.from("not an image"))).toBeNull();
    expect(detectImage(Buffer.alloc(0))).toBeNull();
  });
});

describe("objectKey", () => {
  it("names objects by slug and content hash", () => {
    const first = objectKey("products", "Studio Monitors", PNG, "png");
    const again = objectKey("products", "Studio Monitors", PNG, "png");
    const other = objectKey("products", "Studio Monitors", JPEG, "jpg");

    expect(first).toBe(again);
    expect(first).toMatch(/^products\/studio-monitors-[a-f0-9]{10}\.png$/);
    expect(other).not.toBe(first);
  });
});

describe("keySegment", () => {
  it("keeps keys url-safe", () => {
    expect(keySegment("  USB-C Desk / Microphone ")).toBe(
      "usb-c-desk-microphone"
    );
  });
});
