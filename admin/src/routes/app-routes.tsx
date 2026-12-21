import { Navigate, Route, Routes } from "react-router-dom";

import { RoleGate } from "@/components/common/role-gate";
import { AppShell } from "@/components/layout/app-shell";
import { SectionPage } from "@/components/layout/section-page";
import { BuyerPage } from "@/pages/account-page";
import { AnalyticsPage } from "@/pages/analytics-page";
import { AssistantPage } from "@/pages/assistant-page";
import { ContentPage } from "@/pages/content-page";
import { CustomerDetailPage } from "@/pages/customer-detail-page";
import { CustomersPage } from "@/pages/customers-page";
import { DashboardPage } from "@/pages/dashboard-page";
import { DiscountsPage } from "@/pages/discounts-page";
import { HelpPage } from "@/pages/help-page";
import { InvoicePage } from "@/pages/invoice-page";
import { InvoicesPage } from "@/pages/invoices-page";
import { LoginPage } from "@/pages/login-page";
import { OrderDetailPage } from "@/pages/order-detail-page";
import { OrdersPage } from "@/pages/orders-page";
import { ProductsPage } from "@/pages/products-page";
import { ReportsPage } from "@/pages/reports-page";
import { SettingsPage } from "@/pages/settings-page";
import { TransactionsPage } from "@/pages/transactions-page";

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/account" element={<BuyerPage />} />
      <Route element={<AppShell />}>
        <Route index element={<DashboardPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="orders/:id" element={<OrderDetailPage />} />
        <Route
          path="products"
          element={
            <RoleGate minimum="admin">
              <ProductsPage />
            </RoleGate>
          }
        />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="customers/:id" element={<CustomerDetailPage />} />
        <Route
          path="content"
          element={
            <RoleGate minimum="admin">
              <ContentPage />
            </RoleGate>
          }
        />
        <Route
          path="online-store"
          element={
            <SectionPage
              step="A6"
              title="Online Store"
              description="Domain, shipping zones and checkout appearance."
              emptyTitle="Storefront settings arrive with the storefront"
              emptyDescription="Domain and shipping zones are configured here once apps/storefront exists. Store profile and checkout options live in Settings today."
              primaryAction={{ label: "Open store settings", to: "/settings" }}
            />
          }
        />
        <Route
          path="finances"
          element={<Navigate to="/finances/invoices" replace />}
        />
        <Route
          path="finances/invoices"
          element={
            <RoleGate minimum="admin">
              <InvoicesPage />
            </RoleGate>
          }
        />
        <Route
          path="finances/invoices/:id"
          element={
            <RoleGate minimum="admin">
              <InvoicePage />
            </RoleGate>
          }
        />
        <Route
          path="finances/transactions"
          element={
            <RoleGate minimum="admin">
              <TransactionsPage />
            </RoleGate>
          }
        />
        <Route
          path="finances/reports"
          element={
            <RoleGate minimum="admin">
              <ReportsPage />
            </RoleGate>
          }
        />
        <Route
          path="analytics"
          element={
            <RoleGate minimum="admin">
              <AnalyticsPage />
            </RoleGate>
          }
        />
        <Route path="assistant" element={<AssistantPage />} />
        <Route
          path="discounts"
          element={
            <RoleGate minimum="admin">
              <DiscountsPage />
            </RoleGate>
          }
        />
        <Route
          path="settings"
          element={
            <RoleGate minimum="admin">
              <SettingsPage />
            </RoleGate>
          }
        />
        <Route path="help" element={<HelpPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
