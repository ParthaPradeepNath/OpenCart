import { useEffect, useState } from "react";

import { readWishlist, WISHLIST_EVENT } from "@/utils/wishlist-storage";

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
