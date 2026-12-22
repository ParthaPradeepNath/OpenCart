import { describe, expect, it, vi } from "vitest";

import {
  readWishlist,
  WISHLIST_EVENT,
  writeWishlistIds,
} from "./wishlist-storage";

const STORAGE_KEY = "opencart.store.wishlist.v1";

describe("readWishlist", () => {
  it("returns an empty list when nothing is stored", () => {
    expect(readWishlist()).toEqual([]);
  });

  it("returns an empty list for malformed JSON", () => {
    window.localStorage.setItem(STORAGE_KEY, "{not json");

    expect(readWishlist()).toEqual([]);
  });

  it("keeps only string ids", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(["a", 1, "b", null])
    );

    expect(readWishlist()).toEqual(["a", "b"]);
  });
});

describe("writeWishlistIds", () => {
  it("persists ids and notifies listeners", () => {
    const listener = vi.fn();
    window.addEventListener(WISHLIST_EVENT, listener);

    writeWishlistIds(["p1", "p2"]);

    expect(
      JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]")
    ).toEqual(["p1", "p2"]);
    expect(listener).toHaveBeenCalledTimes(1);

    window.removeEventListener(WISHLIST_EVENT, listener);
  });
});
