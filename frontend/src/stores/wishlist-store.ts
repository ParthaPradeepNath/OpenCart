import { pushWishlist } from "@/services/wishlist-service";
import { readWishlist, writeWishlistIds } from "@/utils/wishlist-storage";

export function isWishlisted(id: string): boolean {
  return readWishlist().includes(id);
}

export function toggleWishlist(id: string): boolean {
  if (typeof window === "undefined") return false;
  const current = readWishlist();
  const next = current.includes(id)
    ? current.filter((value) => value !== id)
    : [...current, id];
  writeWishlistIds(next);
  const saved = next.includes(id);
  void pushWishlist(id, saved);
  return saved;
}
