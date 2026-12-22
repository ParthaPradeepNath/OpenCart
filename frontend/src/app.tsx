import { useLocation } from "react-router-dom";

import { NotchToaster } from "notch-toast";

import GradualBlur from "@/components/common/gradual-blur";
import { ScrollToTop } from "@/components/common/scroll-to-top";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { CartDrawer } from "@/features/cart/components/cart-drawer";
import { WishlistSync } from "@/features/wishlist/components/wishlist-sync";
import { AppRoutes } from "@/routes/app-routes";

export function App() {
  const { pathname } = useLocation();
  const bare =
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname.startsWith("/admin");

  return (
    <div className="bg-paper text-ink flex min-h-screen flex-col">
      <ScrollToTop />
      <WishlistSync />
      {bare ? null : <SiteHeader />}
      <main className="flex-1">
        <AppRoutes />
      </main>
      <NotchToaster position="top-center" mode="floating" animation="smooth" />
      {bare ? null : <SiteFooter />}
      {bare ? null : <CartDrawer />}
      {bare ? null : (
        <GradualBlur
          target="page"
          position="bottom"
          height="120px"
          strength={1.1}
          layers={5}
          curve="ease-out"
          opacity={0.85}
          zIndex={20}
          className="max-sm:!h-20"
        />
      )}
    </div>
  );
}
