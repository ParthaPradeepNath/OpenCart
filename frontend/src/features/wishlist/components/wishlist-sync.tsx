import { useEffect, useRef } from "react";

import { useSession } from "@/hooks/use-session";
import { mergeWishlist } from "@/services/wishlist-service";

export function WishlistSync() {
  const { data: session } = useSession();
  const syncedFor = useRef<string | null>(null);

  useEffect(() => {
    const email = session?.email;
    if (!email || syncedFor.current === email) return;
    syncedFor.current = email;
    void mergeWishlist();
  }, [session?.email]);

  return null;
}
