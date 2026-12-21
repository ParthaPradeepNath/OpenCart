import { useEffect, useRef } from "react";
import { Route, Routes, useLocation } from "react-router-dom";

import { NotchToaster } from "notch-toast";

import { CartDrawer } from "@/components/cart-drawer";
import GradualBlur from "@/components/GradualBlur";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { AccountPage } from "@/features/account/account-page";
import { AuthPage } from "@/features/auth/login-page";
import { CartPage } from "@/features/cart/cart-page";
import { CheckoutPage } from "@/features/checkout/checkout-page";
import { ConfirmationPage } from "@/features/checkout/confirmation-page";
import { NotFoundPage } from "@/features/content/not-found-page";
import { PageView } from "@/features/content/page-view";
import { HomePage } from "@/features/home/home-page";
import { ProductPage } from "@/features/product/product-page";
import { ShopPage } from "@/features/shop/shop-page";
import { useSession } from "@/lib/session";
import { mergeWishlist } from "@/lib/wishlist";

function WishlistSync() {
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

function ScrollToTop() {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const jump = () => {
        let target: Element | null = null;
        try {
          target = document.querySelector(hash);
        } catch {
          return true;
        }
        if (!target) return false;
        target.scrollIntoView({ block: "start" });
        return true;
      };
      if (jump()) return;
      const timers = [120, 400, 900].map((delay) =>
        window.setTimeout(jump, delay)
      );
      return () => timers.forEach(clearTimeout);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, search, hash]);

  return null;
}

export function App() {
  const { pathname } = useLocation();
  const bare = pathname === "/login" || pathname === "/signup";

  return (
    <div className="bg-paper text-ink flex min-h-screen flex-col">
      <ScrollToTop />
      <WishlistSync />
      {bare ? null : <SiteHeader />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/shop/:category" element={<ShopPage />} />
          <Route path="/product/:slug" element={<ProductPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/order/:orderNo" element={<ConfirmationPage />} />
          <Route path="/order" element={<ConfirmationPage />} />
          <Route path="/pages/:slug" element={<PageView />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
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
