import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";

import { AccountPage } from "@/pages/account-page";
import { CartPage } from "@/pages/cart-page";
import { CheckoutPage } from "@/pages/checkout-page";
import { ConfirmationPage } from "@/pages/confirmation-page";
import { HomePage } from "@/pages/home-page";
import { AuthPage } from "@/pages/login-page";
import { NotFoundPage } from "@/pages/not-found-page";
import { PageView } from "@/pages/page-view";
import { ProductPage } from "@/pages/product-page";
import { ShopPage } from "@/pages/shop-page";

const AdminApp = lazy(() =>
  import("@/admin/app").then((module) => ({ default: module.AdminApp }))
);

function AdminFallback() {
  return (
    <div className="bg-paper text-subtle grid min-h-screen place-items-center text-[13px]">
      Loading your store…
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<AdminFallback />}>
            <AdminApp />
          </Suspense>
        }
      />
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
  );
}
