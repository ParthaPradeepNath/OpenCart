import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import { ChevronDown, X } from "@/components/icons";
import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { can, useRole } from "@/components/role-gate";
import type { AdminRole } from "@/lib/auth-client";
import { cn } from "@/lib/cn";
import { NAV, NAV_FOOTER, NAV_SECONDARY, type NavItem } from "@/lib/nav";
import { useUiStore } from "@/lib/ui-store";

function isActive(pathname: string, to: string) {
  if (to === "/") return pathname === "/";
  return pathname === to || pathname.startsWith(`${to}/`);
}

function visible(item: NavItem, role: AdminRole) {
  return can(role, (item.minRole ?? "support") as AdminRole);
}

function NavRow({ item, collapsed, depth = 0 }: { item: NavItem; collapsed: boolean; depth?: number }) {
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
          : "text-muted-foreground hover:bg-surface-hover hover:text-foreground",
      )}
    >
      {active && !collapsed ? (
        <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-primary" />
      ) : null}
      {depth === 0 ? (
        <Icon className={cn("size-[18px] shrink-0", active ? "text-primary" : "text-subtle-foreground group-hover:text-muted-foreground")} />
      ) : (
        <span className={cn("size-1.5 shrink-0 rounded-full", active ? "bg-primary" : "bg-border-strong")} />
      )}
      {!collapsed ? <span className="truncate">{item.label}</span> : null}
      {!collapsed && item.badge === "orders" ? <OrdersBadge /> : null}
      {collapsed && item.badge === "orders" ? (
        <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-primary" />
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
    <span className="ml-auto rounded-md bg-primary-soft px-1.5 py-0.5 text-[11px] font-semibold text-primary tabular">
      {data ? data.count : "—"}
    </span>
  );
}

function FinancesRow({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const { pathname } = useLocation();
  const childActive = item.children?.some((child) => pathname === child.to) ?? false;
  const [open, setOpen] = useState(childActive);
  const Icon = item.icon;

  return (
    <div>
      <button
        type="button"
        onClick={() => (collapsed ? undefined : setOpen((value) => !value))}
        aria-expanded={open}
        className={cn(
          "group relative flex h-10 w-full items-center gap-3 rounded-[10px] text-[13.5px] font-medium transition-colors",
          collapsed ? "justify-center px-0" : "px-3",
          childActive || open ? "text-foreground" : "text-muted-foreground hover:bg-surface-hover hover:text-foreground",
        )}
      >
        <Icon className={cn("size-[18px] shrink-0", childActive ? "text-primary" : "text-subtle-foreground group-hover:text-muted-foreground")} />
        {!collapsed ? (
          <>
            <span className="truncate">{item.label}</span>
            <ChevronDown className={cn("ml-auto size-4 text-subtle-foreground transition-transform", open && "rotate-180")} />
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
                "flex h-9 w-full items-center gap-3 rounded-[10px] pl-9 pr-3 text-[13px] font-medium transition-colors",
                pathname === child.to ? "text-primary" : "text-muted-foreground hover:bg-surface-hover hover:text-foreground",
              )}
            >
              <span className={cn("size-1.5 rounded-full", pathname === child.to ? "bg-primary" : "bg-border-strong")} />
              {child.label}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function SidebarContent({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const role = useRole();
  return (
    <div className="flex h-full w-full flex-col" onClick={onNavigate}>
      <div className={cn("flex h-16 shrink-0 items-center gap-2.5", collapsed ? "justify-center px-0" : "px-5")}>
        <BrandMark size={30} />
        {!collapsed ? <span className="text-[17px] font-semibold tracking-[-0.02em]">OpenCart</span> : null}
      </div>

      <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4">
        <div className="space-y-0.5">
          <p className={cn("mb-1 px-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-subtle-foreground", collapsed && "sr-only")}>Menu</p>
          {NAV.filter((item) => visible(item, role)).map((item) => (
            <NavRow key={item.to} item={item} collapsed={collapsed} />
          ))}
        </div>

        <div className="my-3 h-px bg-border" />

        <div className="space-y-0.5">
          {NAV_SECONDARY.filter((item) => visible(item, role)).map((item) =>
            item.children ? (
              <FinancesRow key={item.to} item={item} collapsed={collapsed} />
            ) : (
              <NavRow key={item.to} item={item} collapsed={collapsed} />
            ),
          )}
        </div>

        <div className="my-3 h-px bg-border" />

        <div className="space-y-0.5">
          {NAV_FOOTER.filter((item) => visible(item, role)).map((item) => (
            <NavRow key={item.to} item={item} collapsed={collapsed} />
          ))}
        </div>
      </nav>
    </div>
  );
}

export function Sidebar() {
  const { sidebarCollapsed, mobileSidebarOpen, setMobileSidebar } = useUiStore();

  return (
    <>
      <aside
        className={cn(
          "hidden shrink-0 border-r border-border bg-surface transition-[width] duration-200 ease-out lg:flex",
          sidebarCollapsed ? "w-[76px]" : "w-[268px]",
        )}
      >
        <SidebarContent collapsed={sidebarCollapsed} />
      </aside>

      {mobileSidebarOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-[#0b1220]/45 backdrop-blur-[2px]" onClick={() => setMobileSidebar(false)} />
          <div className="absolute inset-y-0 left-0 w-[272px] border-r border-border bg-surface shadow-pop animate-sheet-in-left">
            <Button variant="ghost" size="iconSm" className="absolute right-3 top-3" onClick={() => setMobileSidebar(false)} aria-label="Close menu">
              <X />
            </Button>
            <SidebarContent collapsed={false} onNavigate={() => setMobileSidebar(false)} />
          </div>
        </div>
      ) : null}
    </>
  );
}
