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
  Users,
  Wallet,
} from "@/admin/components/common/icons";
import type { NavItem } from "@/admin/types/navigation";

export const NAV: NavItem[] = [
  { label: "Dashboard", to: "/admin", icon: House },
  { label: "Orders", to: "/admin/orders", icon: ShoppingCart, badge: "orders" },
  {
    label: "Products",
    to: "/admin/products",
    icon: ShoppingBag,
    minRole: "admin",
  },
  { label: "Customers", to: "/admin/customers", icon: Users },
  { label: "Content", to: "/admin/content", icon: FileText, minRole: "admin" },
];

export const NAV_SECONDARY: NavItem[] = [
  {
    label: "Finances",
    to: "/admin/finances",
    icon: Wallet,
    minRole: "admin",
    children: [
      { label: "Invoices", to: "/admin/finances/invoices" },
      { label: "Transactions", to: "/admin/finances/transactions" },
      { label: "Reports", to: "/admin/finances/reports" },
    ],
  },
  {
    label: "Analytics",
    to: "/admin/analytics",
    icon: ChartColumn,
    minRole: "admin",
  },
  {
    label: "Discounts",
    to: "/admin/discounts",
    icon: BadgePercent,
    minRole: "admin",
  },
];

export const NAV_FOOTER: NavItem[] = [
  {
    label: "Settings",
    to: "/admin/settings",
    icon: Settings,
    minRole: "admin",
  },
  { label: "Help & Support", to: "/admin/help", icon: CircleQuestion },
];

export const SEARCHABLE_PAGES: { label: string; to: string; hint: string }[] = [
  { label: "Dashboard", to: "/admin", hint: "Overview" },
  { label: "Orders", to: "/admin/orders", hint: "Fulfilment" },
  { label: "Products", to: "/admin/products", hint: "Catalog" },
  { label: "Customers", to: "/admin/customers", hint: "People" },
  { label: "Content", to: "/admin/content", hint: "Pages & blog" },
  { label: "Invoices", to: "/admin/finances/invoices", hint: "Finances" },
  {
    label: "Transactions",
    to: "/admin/finances/transactions",
    hint: "Finances",
  },
  { label: "Reports", to: "/admin/finances/reports", hint: "Finances" },
  { label: "Analytics", to: "/admin/analytics", hint: "Traffic & cohorts" },
  { label: "Discounts", to: "/admin/discounts", hint: "Promotions" },
  { label: "Settings", to: "/admin/settings", hint: "Store configuration" },
  { label: "Help & Support", to: "/admin/help", hint: "Docs & contact" },
  {
    label: "AI Assistant",
    to: "/admin/assistant",
    hint: "Ask about the store",
  },
  { label: "New product", to: "/admin/products", hint: "Create" },
];

export { Receipt, ChartPie };
