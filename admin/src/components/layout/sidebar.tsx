import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { useQuery } from "@tanstack/react-query";

import { BrandMark } from "@/components/common/brand";
import { ChevronDown, X } from "@/components/common/icons";
import { can, useRole } from "@/components/common/role-gate";
import { Button } from "@/components/ui/button";
import { NAV, NAV_FOOTER, NAV_SECONDARY } from "@/constants/nav";
import { api } from "@/services/api-client";
import type { AdminRole } from "@/services/auth-client";
import { useUiStore } from "@/stores/ui-store";
import type { NavItem } from "@/types/navigation";
import { cn } from "@/utils/cn";

function isActive(pathname: string, to: string) {
  if (to === "/") return pathname === "/";
  return pathname === to || pathname.startsWith(`${to}/`);
}

function visible(item: NavItem, role: AdminRole) {
  return can(role, (item.minRole ?? "support") as AdminRole);
}

function NavRow({
  item,
  collapsed,
  depth = 0,
}: {
  item: NavItem;
  collapsed: boolean;
  depth?: number;
}) {
  const { pathname } = useLocation();
  const active = isActive(pathname, item.to);
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      title={collapsed ? item.label : undefined}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-10 w-full items-center gap-3 rounded-[10px] text-[13.5px] font-medium transition-colors",
        collapsed ? "justify-center px-0" : "px-3",
        depth > 0 && !collapsed && "h-9 pl-9 text-[13px]",
        active
          ? "bg-primary-soft text-primary"
          : "text-muted-foreground hover:bg-surface-hover hover:text-foreground"
      )}
    >
      {depth === 0 ? (
        <Icon
          className={cn(
            "size-[18px] shrink-0",
            active
              ? "text-primary"
              : "text-subtle-foreground group-hover:text-muted-foreground"
          )}
        />
      ) : (
        <span
          className={cn(
            "size-1.5 shrink-0 rounded-full",
            active ? "bg-primary" : "bg-border-strong"
          )}
        />
      )}
      {!collapsed ? <span className="truncate">{item.label}</span> : null}
      {!collapsed && item.badge === "orders" ? <OrdersBadge /> : null}
      {collapsed && item.badge === "orders" ? (
        <span className="bg-primary absolute top-1.5 right-1.5 size-1.5 rounded-full" />
      ) : null}
    </Link>
  );
}

function OrdersBadge() {
  const { data } = useQuery({
    queryKey: ["orders", "open-count"],
    queryFn: () => api.get<{ count: number }>("/api/orders/open-count"),
    staleTime: 60_000,
  });
  return (
    <span className="bg-primary-soft text-primary tabular ml-auto rounded-md px-1.5 py-0.5 text-[11px] font-semibold">
      {data ? data.count : "—"}
    </span>
  );
}

function FinancesRow({
  item,
  collapsed,
}: {
  item: NavItem;
  collapsed: boolean;
}) {
  const { pathname } = useLocation();
  const setSidebarCollapsed = useUiStore((state) => state.setSidebarCollapsed);
  const childActive =
    item.children?.some((child) => pathname === child.to) ?? false;
  const [open, setOpen] = useState(childActive);
  const Icon = item.icon;

  return (
    <div>
      <button
        type="button"
        aria-label={item.label}
        onClick={() => {
          if (collapsed) {
            setSidebarCollapsed(false);
            setOpen(true);
            return;
          }
          setOpen((value) => !value);
        }}
        aria-expanded={open}
        className={cn(
          "group relative flex h-10 w-full items-center gap-3 rounded-[10px] text-[13.5px] font-medium transition-colors",
          collapsed ? "justify-center px-0" : "px-3",
          childActive || open
            ? "text-foreground"
            : "text-muted-foreground hover:bg-surface-hover hover:text-foreground"
        )}
      >
        <Icon
          className={cn(
            "size-[18px] shrink-0",
            childActive
              ? "text-primary"
              : "text-subtle-foreground group-hover:text-muted-foreground"
          )}
        />
        {!collapsed ? (
          <>
            <span className="truncate">{item.label}</span>
            <ChevronDown
              className={cn(
                "text-subtle-foreground ml-auto size-4 transition-transform",
                open && "rotate-180"
              )}
            />
          </>
        ) : null}
      </button>
      {!collapsed && open && item.children ? (
        <div className="mt-0.5 space-y-0.5">
          {item.children.map((child) => (
            <Link
              key={child.to}
              to={child.to}
              className={cn(
                "flex h-9 w-full items-center gap-3 rounded-[10px] pr-3 pl-9 text-[13px] font-medium transition-colors",
                pathname === child.to
                  ? "text-primary"
                  : "text-muted-foreground hover:bg-surface-hover hover:text-foreground"
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  pathname === child.to ? "bg-primary" : "bg-border-strong"
                )}
              />
              {child.label}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function SidebarContent({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const role = useRole();
  return (
    <div className="flex h-full w-full flex-col" onClick={onNavigate}>
      <div
        className={cn(
          "flex h-16 shrink-0 items-center gap-2.5",
          collapsed ? "justify-center px-0" : "px-5"
        )}
      >
        <BrandMark size={30} />
        {!collapsed ? (
          <span className="text-[17px] font-semibold tracking-[-0.02em]">
            OpenCart
          </span>
        ) : null}
      </div>

      <nav className="flex flex-1 flex-col overflow-x-hidden overflow-y-auto px-3 pt-3 pb-4">
        <div className="space-y-0.5">
          {NAV.filter((item) => visible(item, role)).map((item) => (
            <NavRow key={item.to} item={item} collapsed={collapsed} />
          ))}
        </div>

        <div className="pt-2" />

        <div className="space-y-0.5">
          {NAV_SECONDARY.filter((item) => visible(item, role)).map((item) =>
            item.children ? (
              <FinancesRow key={item.to} item={item} collapsed={collapsed} />
            ) : (
              <NavRow key={item.to} item={item} collapsed={collapsed} />
            )
          )}
        </div>

        <div className="mt-auto pt-6">
          <div className="space-y-0.5">
            {NAV_FOOTER.filter((item) => visible(item, role)).map((item) => (
              <NavRow key={item.to} item={item} collapsed={collapsed} />
            ))}
          </div>
        </div>
      </nav>
    </div>
  );
}

export function Sidebar() {
  const { sidebarCollapsed, mobileSidebarOpen, setMobileSidebar } =
    useUiStore();

  return (
    <>
      <aside
        className={cn(
          "hidden shrink-0 bg-transparent transition-[width] duration-200 ease-out lg:flex",
          sidebarCollapsed ? "w-[76px]" : "w-[268px]"
        )}
      >
        <SidebarContent collapsed={sidebarCollapsed} />
      </aside>

      {mobileSidebarOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-[#0b1220]/45 backdrop-blur-[2px]"
            onClick={() => setMobileSidebar(false)}
          />
          <div className="border-border bg-surface shadow-pop animate-sheet-in-left absolute inset-y-0 left-0 w-[272px] border-r">
            <Button
              variant="ghost"
              size="iconSm"
              className="absolute top-3 right-3"
              onClick={() => setMobileSidebar(false)}
              aria-label="Close menu"
            >
              <X />
            </Button>
            <SidebarContent
              collapsed={false}
              onNavigate={() => setMobileSidebar(false)}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
