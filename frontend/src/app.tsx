import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { CartDrawer } from "@/components/cart-drawer";
import { CartPage } from "@/features/cart/cart-page";
import { CheckoutPage } from "@/features/checkout/checkout-page";
import { ConfirmationPage } from "@/features/checkout/confirmation-page";
import { AuthPage } from "@/features/auth/login-page";
import { NotFoundPage } from "@/features/content/not-found-page";
import { PageView } from "@/features/content/page-view";
import { HomePage } from "@/features/home/home-page";
import { ProductPage } from "@/features/product/product-page";
import { ShopPage } from "@/features/shop/shop-page";

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, search]);
  return null;
}

export function App() {
  const { pathname } = useLocation();
  const bare = pathname === "/login" || pathname === "/signup";

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <ScrollToTop />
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
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/order/:orderNo" element={<ConfirmationPage />} />
          <Route path="/pages/:slug" element={<PageView />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      {bare ? null : <SiteFooter />}
      {bare ? null : <CartDrawer />}
    </div>
  );
}
