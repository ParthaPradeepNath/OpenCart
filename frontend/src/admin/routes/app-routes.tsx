import { Navigate, Route, Routes } from "react-router-dom";

import { RoleGate } from "@/admin/components/common/role-gate";
import { AppShell } from "@/admin/components/layout/app-shell";
import { AnalyticsPage } from "@/admin/pages/analytics-page";
import { AssistantPage } from "@/admin/pages/assistant-page";
import { ContentPage } from "@/admin/pages/content-page";
import { CustomerDetailPage } from "@/admin/pages/customer-detail-page";
import { CustomersPage } from "@/admin/pages/customers-page";
import { DashboardPage } from "@/admin/pages/dashboard-page";
import { DiscountsPage } from "@/admin/pages/discounts-page";
import { HelpPage } from "@/admin/pages/help-page";
import { InvoicePage } from "@/admin/pages/invoice-page";
import { InvoicesPage } from "@/admin/pages/invoices-page";
import { OrderDetailPage } from "@/admin/pages/order-detail-page";
import { OrdersPage } from "@/admin/pages/orders-page";
import { ProductsPage } from "@/admin/pages/products-page";
import { ReportsPage } from "@/admin/pages/reports-page";
import { SettingsPage } from "@/admin/pages/settings-page";
import { TransactionsPage } from "@/admin/pages/transactions-page";

export function AppRoutes() {
  return (
    <Routes>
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
          path="finances"
          element={<Navigate to="/admin/finances/invoices" replace />}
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
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}
