import { useEffect, useState } from "react";

const STORAGE_KEY = "opencart.store.wishlist.v1";

export function readWishlist(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === "string")
      : [];
  } catch {
    return [];
  }
}

export function isWishlisted(id: string): boolean {
  return readWishlist().includes(id);
}

export function toggleWishlist(id: string): boolean {
  if (typeof window === "undefined") return false;
  const current = readWishlist();
  const next = current.includes(id)
    ? current.filter((value) => value !== id)
    : [...current, id];
  write(next);
  const saved = next.includes(id);
  void pushWishlist(id, saved);
  return saved;
}

const WISHLIST_EVENT = "opencart:wishlist";

export type ServerWishlistItem = {
  productId: string;
  slug: string;
  name: string;
  priceCents: number;
  compareAtCents: number | null;
  imageUrl: string | null;
  stock: number;
  rating: number;
  categoryName: string | null;
  categorySlug: string | null;
};

function write(ids: string[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  window.dispatchEvent(new Event(WISHLIST_EVENT));
}

export async function pullWishlist(): Promise<string[]> {
  const response = await fetch("/api/account/wishlist", {
    credentials: "include",
  });
  if (!response.ok) return readWishlist();
  const body = (await response.json()) as { wishlist?: ServerWishlistItem[] };
  const ids = (body.wishlist ?? []).map((item) => item.productId);
  write(ids);
  return ids;
}

export async function mergeWishlist(): Promise<string[]> {
  const response = await fetch("/api/account/wishlist/merge", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ productIds: readWishlist() }),
  });
  if (!response.ok) return readWishlist();
  const body = (await response.json()) as { wishlist?: ServerWishlistItem[] };
  const ids = (body.wishlist ?? []).map((item) => item.productId);
  write(ids);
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

export function useWishlistIds(): string[] {
  const [ids, setIds] = useState<string[]>(() => readWishlist());

  useEffect(() => {
    const sync = () => setIds(readWishlist());
    window.addEventListener(WISHLIST_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(WISHLIST_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return ids;
}
