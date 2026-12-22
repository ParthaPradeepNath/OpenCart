import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { writeWishlistIds } from "@/utils/wishlist-storage";

import { useWishlistIds } from "./use-wishlist";

describe("useWishlistIds", () => {
  it("reads saved ids", () => {
    writeWishlistIds(["a", "b"]);

    const { result } = renderHook(() => useWishlistIds());

    expect(result.current).toEqual(["a", "b"]);
  });

  it("syncs when the wishlist changes elsewhere", () => {
    const { result } = renderHook(() => useWishlistIds());

    act(() => writeWishlistIds(["c"]));

    expect(result.current).toEqual(["c"]);
  });
});
