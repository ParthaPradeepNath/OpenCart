import type { ComponentType, SVGProps } from "react";
import {
  BadgePercent,
  ChartColumn,
  ChartPie,
  CircleQuestion,
  FileText,
  House,
  Receipt,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Store,
  Users,
  Wallet,
} from "@/components/icons";

export type NavRole = "support" | "admin" | "owner";

export type NavItem = {
  label: string;
  to: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  badge?: "orders";
  minRole?: NavRole;
  children?: { label: string; to: string }[];
};

export const NAV: NavItem[] = [
  { label: "Dashboard", to: "/", icon: House },
  { label: "Orders", to: "/orders", icon: ShoppingCart, badge: "orders" },
  { label: "Products", to: "/products", icon: ShoppingBag, minRole: "admin" },
  { label: "Customers", to: "/customers", icon: Users },
  { label: "Content", to: "/content", icon: FileText, minRole: "admin" },
  { label: "Online Store", to: "/online-store", icon: Store, minRole: "admin" },
];

export const NAV_SECONDARY: NavItem[] = [
  {
    label: "Finances",
    to: "/finances",
    icon: Wallet,
    minRole: "admin",
    children: [
      { label: "Invoices", to: "/finances/invoices" },
      { label: "Transactions", to: "/finances/transactions" },
      { label: "Reports", to: "/finances/reports" },
    ],
  },
  { label: "Analytics", to: "/analytics", icon: ChartColumn, minRole: "admin" },
  { label: "Discounts", to: "/discounts", icon: BadgePercent, minRole: "admin" },
];

export const NAV_FOOTER: NavItem[] = [
  { label: "Settings", to: "/settings", icon: Settings, minRole: "admin" },
  { label: "Help & Support", to: "/help", icon: CircleQuestion },
];

export const SEARCHABLE_PAGES: { label: string; to: string; hint: string }[] = [
  { label: "Dashboard", to: "/", hint: "Overview" },
  { label: "Orders", to: "/orders", hint: "Fulfilment" },
  { label: "Products", to: "/products", hint: "Catalog" },
  { label: "Customers", to: "/customers", hint: "People" },
  { label: "Content", to: "/content", hint: "Pages & blog" },
  { label: "Online Store", to: "/online-store", hint: "Store settings" },
  { label: "Invoices", to: "/finances/invoices", hint: "Finances" },
  { label: "Transactions", to: "/finances/transactions", hint: "Finances" },
  { label: "Reports", to: "/finances/reports", hint: "Finances" },
  { label: "Analytics", to: "/analytics", hint: "Traffic & cohorts" },
  { label: "Discounts", to: "/discounts", hint: "Promotions" },
  { label: "Settings", to: "/settings", hint: "Store configuration" },
  { label: "Help & Support", to: "/help", hint: "Docs & contact" },
  { label: "AI Assistant", to: "/assistant", hint: "Ask about the store" },
  { label: "New product", to: "/products", hint: "Create" },
];

export { Receipt, ChartPie };
