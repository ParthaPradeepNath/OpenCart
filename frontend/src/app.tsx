import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/app-shell";
import { SectionPage } from "@/components/layout/section-page";
import { LoginPage } from "@/features/auth/login-page";
import { DashboardPage } from "@/features/dashboard/dashboard-page";

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<AppShell />}>
        <Route index element={<DashboardPage />} />
        <Route
          path="orders"
          element={
            <SectionPage
              step="A3"
              title="Orders"
              description="Every order, its payment state and where it is in fulfilment."
              emptyTitle="Orders land here next"
              emptyDescription="The list, order page, ship and refund actions arrive in build step A3."
            />
          }
        />
        <Route
          path="products"
          element={
            <SectionPage
              step="A2"
              title="Products"
              description="Catalog, pricing, stock and status."
              emptyTitle="Your catalog comes next"
              emptyDescription="Create, edit and publish products from this screen in build step A2."
            />
          }
        />
        <Route
          path="customers"
          element={
            <SectionPage
              step="A4"
              title="Customers"
              description="Segments, spend and history for everyone who buys."
              emptyTitle="Customers appear once orders start"
              emptyDescription="Profiles, segments and order history arrive in build step A4."
            />
          }
        />
        <Route
          path="content"
          element={
            <SectionPage
              step="A6"
              title="Content"
              description="Pages, blog posts and navigation."
              emptyTitle="No pages yet"
              emptyDescription="Draft and publish store pages in build step A6."
            />
          }
        />
        <Route
          path="online-store"
          element={
            <SectionPage
              step="A6"
              title="Online Store"
              description="Store profile, domain, payments and shipping."
              emptyTitle="Store setup arrives in A6"
              emptyDescription="Add your domain, connect a payment provider and set shipping zones."
            />
          }
        />
        <Route
          path="finances"
          element={
            <SectionPage
              step="A5"
              title="Finances"
              description="Invoices, transactions and reports."
              emptyTitle="Money lives here soon"
              emptyDescription="Invoices, the payment log and reports arrive in build step A5."
            />
          }
        />
        <Route
          path="finances/invoices"
          element={
            <SectionPage
              step="A5"
              title="Invoices"
              description="Every invoice, its status and total."
              emptyTitle="No invoices yet"
              emptyDescription="Invoice list and hosted invoice pages arrive in build step A5."
            />
          }
        />
        <Route
          path="finances/transactions"
          element={
            <SectionPage
              step="A5"
              title="Transactions"
              description="Payment log with provider references and fees."
              emptyTitle="No transactions yet"
              emptyDescription="The payment log arrives in build step A5."
            />
          }
        />
        <Route
          path="finances/reports"
          element={
            <SectionPage
              step="A5"
              title="Reports"
              description="Sales, profit and tax by period, product and channel."
              emptyTitle="No reports yet"
              emptyDescription="Sales and profit reports arrive in build step A5."
            />
          }
        />
        <Route
          path="analytics"
          element={
            <SectionPage
              step="A6"
              title="Analytics"
              description="Traffic, funnel and cohorts."
              emptyTitle="Analytics arrives in A6"
              emptyDescription="Traffic sources, checkout funnel and cohorts land in build step A6."
            />
          }
        />
        <Route
          path="discounts"
          element={
            <SectionPage
              step="A4"
              title="Discounts"
              description="Codes, rules and usage."
              emptyTitle="No discount codes yet"
              emptyDescription="Create percent, fixed and free-shipping codes in build step A4."
            />
          }
        />
        <Route
          path="settings"
          element={
            <SectionPage
              step="A6"
              title="Settings"
              description="Profile, team, notifications, taxes and integrations."
              emptyTitle="Settings arrive in A6"
              emptyDescription="Team roles, notification rules and integrations are configured here."
            />
          }
        />
        <Route
          path="help"
          element={
            <SectionPage
              step="A6"
              title="Help & Support"
              description="Guides, contact and system status."
              emptyTitle="Help centre arrives in A6"
              emptyDescription="Search articles and reach support from this page."
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
