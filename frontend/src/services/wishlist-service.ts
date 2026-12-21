import type { ServerWishlistItem } from "@/types/wishlist";
import { readWishlist, writeWishlistIds } from "@/utils/wishlist-storage";

async function readIds(response: Response): Promise<string[] | null> {
  if (!response.ok) return null;
  const body = (await response.json()) as { wishlist?: ServerWishlistItem[] };
  return (body.wishlist ?? []).map((item) => item.productId);
}

export async function pullWishlist(): Promise<string[]> {
  const ids = await readIds(
    await fetch("/api/account/wishlist", { credentials: "include" })
  );
  if (!ids) return readWishlist();
  writeWishlistIds(ids);
  return ids;
}

export async function mergeWishlist(): Promise<string[]> {
  const ids = await readIds(
    await fetch("/api/account/wishlist/merge", {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ productIds: readWishlist() }),
    })
  );
  if (!ids) return readWishlist();
  writeWishlistIds(ids);
  return ids;
}

export function pushWishlist(id: string, saved: boolean) {
  const request = saved
    ? fetch("/api/account/wishlist", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ productId: id }),
      })
    : fetch(`/api/account/wishlist/${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
      });
  return request.catch(() => undefined);
}
