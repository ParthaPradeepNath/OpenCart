import { createHmac, timingSafeEqual } from "node:crypto";

import { env } from "../env";

export function normalizeOrderNo(value: string) {
  return value.startsWith("#") ? value : `#${value}`;
}

export function publicOrderNo(orderNo: string) {
  return orderNo.replace(/^#/, "");
}

function orderToken(orderNo: string) {
  return createHmac("sha256", env.BETTER_AUTH_SECRET)
    .update(orderNo)
    .digest("hex")
    .slice(0, 18);
}

export function matchesOrderToken(orderNo: string, token: string | undefined) {
  if (!token) return false;
  const expected = Buffer.from(orderToken(normalizeOrderNo(orderNo)));
  const provided = Buffer.from(token);
  return (
    expected.length === provided.length && timingSafeEqual(expected, provided)
  );
}

export function signOrderToken(orderNo: string) {
  return orderToken(normalizeOrderNo(orderNo));
}
