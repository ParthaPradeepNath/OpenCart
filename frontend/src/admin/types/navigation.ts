import type { ComponentType, SVGProps } from "react";

export type NavRole = "support" | "admin" | "owner";

export type NavItem = {
  label: string;
  to: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  badge?: "orders";
  minRole?: NavRole;
  children?: { label: string; to: string }[];
};
