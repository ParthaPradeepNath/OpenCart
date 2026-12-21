import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/app-shell";
import { RoleGate } from "@/components/role-gate";
import { SectionPage } from "@/components/layout/section-page";
import { BuyerPage } from "@/features/account/buyer-page";
import { AnalyticsPage } from "@/features/analytics/analytics-page";
import { AssistantPage } from "@/features/assistant/assistant-page";
import { LoginPage } from "@/features/auth/login-page";
import { ContentPage } from "@/features/content/content-page";
import { CustomerDetailPage } from "@/features/customers/customer-detail-page";
import { CustomersPage } from "@/features/customers/customers-page";
import { DashboardPage } from "@/features/dashboard/dashboard-page";
import { DiscountsPage } from "@/features/discounts/discounts-page";
import { InvoicePage } from "@/features/finances/invoice-page";
import { InvoicesPage } from "@/features/finances/invoices-page";
import { ReportsPage } from "@/features/finances/reports-page";
import { TransactionsPage } from "@/features/finances/transactions-page";
import { HelpPage } from "@/features/help/help-page";
import { OrderDetailPage } from "@/features/orders/order-detail-page";
import { OrdersPage } from "@/features/orders/orders-page";
import { ProductsPage } from "@/features/products/products-page";
import { SettingsPage } from "@/features/settings/settings-page";

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/account" element={<BuyerPage />} />
      <Route element={<AppShell />}>
        <Route index element={<DashboardPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="orders/:id" element={<OrderDetailPage />} />
        <Route path="products" element={<RoleGate minimum="admin"><ProductsPage /></RoleGate>} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="customers/:id" element={<CustomerDetailPage />} />
        <Route path="content" element={<RoleGate minimum="admin"><ContentPage /></RoleGate>} />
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
        <Route path="finances" element={<Navigate to="/finances/invoices" replace />} />
        <Route path="finances/invoices" element={<RoleGate minimum="admin"><InvoicesPage /></RoleGate>} />
        <Route path="finances/invoices/:id" element={<RoleGate minimum="admin"><InvoicePage /></RoleGate>} />
        <Route path="finances/transactions" element={<RoleGate minimum="admin"><TransactionsPage /></RoleGate>} />
        <Route path="finances/reports" element={<RoleGate minimum="admin"><ReportsPage /></RoleGate>} />
        <Route path="analytics" element={<RoleGate minimum="admin"><AnalyticsPage /></RoleGate>} />
        <Route path="assistant" element={<AssistantPage />} />
        <Route path="discounts" element={<RoleGate minimum="admin"><DiscountsPage /></RoleGate>} />
        <Route path="settings" element={<RoleGate minimum="admin"><SettingsPage /></RoleGate>} />
        <Route path="help" element={<HelpPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
