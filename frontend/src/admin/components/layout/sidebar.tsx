import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { useQuery } from "@tanstack/react-query";
import {
  animate,
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";

import { ChevronDown, X } from "@/admin/components/common/icons";
import { can, useRole } from "@/admin/components/common/role-gate";
import { Button } from "@/admin/components/ui/button";
import { NAV, NAV_FOOTER, NAV_SECONDARY } from "@/admin/constants/nav";
import { api } from "@/admin/services/api-client";
import { useUiStore } from "@/admin/stores/ui-store";
import type { NavItem } from "@/admin/types/navigation";
import BranchedMenu from "@/components/BranchedMenu";
import { BrandMark } from "@/components/common/brand";
import type { AdminRole } from "@/services/auth-client";
import { cn } from "@/utils/cn";

function isActive(pathname: string, to: string) {
  if (to === "/admin") return pathname === "/admin" || pathname === "/admin/";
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
    <span className="bg-primary-soft text-primary tabular ml-auto rounded-[12px] px-1.5 py-0.5 text-[11px] font-semibold">
      {data ? data.count : "—"}
    </span>
  );
}

const staggeredElements = new WeakSet<Element>();

function FinancesTree({
  label,
  children,
  activePath,
  onSelect,
  closing,
  onClosed,
}: {
  label: string;
  children: { label: string; to: string }[];
  activePath: string;
  onSelect: (to: string) => void;
  closing: boolean;
  onClosed: () => void;
}) {
  const scope = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  useLayoutEffect(() => {
    const root = scope.current;
    if (!root) return;
    if (reduceMotion) {
      const rows = root.querySelectorAll(".branched-menu__item");
      animate(rows, { opacity: [0, 1] }, { duration: 0.15, ease: "easeOut" });
      return;
    }

    const collect = <T extends Element>(selector: string) =>
      Array.from(root.querySelectorAll<T>(selector)).filter(
        (element) => !staggeredElements.has(element)
      );
    const rows = collect<HTMLElement>(".branched-menu__item");
    const [trunk, ...branches] = collect<SVGPathElement>(
      ".branched-menu__base"
    );
    for (const element of rows) staggeredElements.add(element);
    for (const element of branches) staggeredElements.add(element);
    if (trunk) staggeredElements.add(trunk);

    const run = (
      element: Element,
      keyframes: Record<string, unknown>,
      delay: number,
      duration = 0.3
    ) =>
      window.setTimeout(
        () => animate(element, keyframes, { duration, ease: "easeOut" }),
        delay
      );

    // waterfall: each row drops in with its own branch, 100ms apart
    const STEP = 100;
    const ENTER = 0.3;
    if (trunk) {
      trunk.style.opacity = "0";
      run(trunk, { opacity: 1 }, 20, 0.2);
    }
    rows.forEach((row, index) => {
      row.style.opacity = "0";
      row.style.transform = "translateY(12px)";
      row.style.filter = "blur(4px)";
      const delay = 40 + index * STEP;
      run(row, { opacity: 1, y: 0, filter: "blur(0px)" }, delay, ENTER);
      const branch = branches[index];
      if (branch) {
        branch.style.opacity = "0";
        run(branch, { opacity: 1 }, delay, ENTER);
      }
    });
  }, [reduceMotion]);

  useEffect(() => {
    if (!closing) return;
    const root = scope.current;
    if (!root) {
      onClosed();
      return;
    }
    if (reduceMotion) {
      const fade = animate(
        root,
        { opacity: 0 },
        { duration: 0.15, ease: "easeOut" }
      );
      void fade.then(onClosed);
      return;
    }

    // reverse waterfall: reports leaves first, then transactions, then invoices
    const rows = Array.from(
      root.querySelectorAll<HTMLElement>(".branched-menu__item")
    ).reverse();
    const branches = Array.from(
      root.querySelectorAll<SVGPathElement>(".branched-menu__base")
    ).slice(1);
    const STEP = 100;
    const EXIT = 0.15;
    const timers: number[] = [];

    rows.forEach((row, index) => {
      const branch = branches[branches.length - 1 - index];
      timers.push(
        window.setTimeout(() => {
          animate(
            row,
            { opacity: 0, y: -12, filter: "blur(4px)" },
            { duration: EXIT, ease: "easeOut" }
          );
          if (branch)
            animate(
              branch,
              { opacity: 0 },
              { duration: EXIT, ease: "easeOut" }
            );
        }, index * STEP)
      );
    });

    timers.push(
      window.setTimeout(() => {
        animate(root, { opacity: 0 }, { duration: 0.12, ease: "easeOut" });
      }, rows.length * STEP)
    );
    timers.push(window.setTimeout(onClosed, rows.length * STEP + 150));

    return () => {
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [closing, onClosed, reduceMotion]);

  return (
    <motion.div
      ref={scope}
      initial={false}
      animate={{ height: "auto" }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="overflow-hidden"
    >
      <BranchedMenu
        key={activePath}
        className="sidebar-branch"
        items={[
          {
            label,
            children: children.map((child) => ({
              value: child.to,
              label: child.label,
            })),
          },
        ]}
        defaultOpen={[0]}
        defaultActive={activePath}
        onSelect={(value) => onSelect(value)}
        color="var(--foreground)"
        accentColor="var(--primary)"
        lineColor="var(--frame)"
        indent={46}
        trunk={21}
        rowHeight={36}
        fontSize={13}
        radius={7}
        lineWidth={1}
      />
    </motion.div>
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
  const navigate = useNavigate();
  const setSidebarCollapsed = useUiStore((state) => state.setSidebarCollapsed);
  const childActive =
    item.children?.some((child) => pathname === child.to) ?? false;
  const [open, setOpen] = useState(childActive);
  const [closing, setClosing] = useState(false);
  const Icon = item.icon;

  const toggle = () => {
    if (open) {
      setClosing(true);
      return;
    }
    setClosing(false);
    setOpen(true);
  };

  const finishClose = useCallback(() => {
    setClosing(false);
    setOpen(false);
  }, []);

  // collapsing the sidebar mid-exit finishes the close immediately
  useEffect(() => {
    if (collapsed && closing) finishClose();
  }, [collapsed, closing, finishClose]);

  return (
    <div>
      <button
        type="button"
        aria-label={item.label}
        onClick={() => {
          if (collapsed) {
            setSidebarCollapsed(false);
            toggle();
            return;
          }
          toggle();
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
      {item.children ? (
        <>
          {(open || closing) && !collapsed ? (
            <FinancesTree
              label={item.label}
              children={item.children}
              activePath={pathname}
              onSelect={(to) => navigate(to)}
              closing={closing}
              onClosed={finishClose}
            />
          ) : null}
        </>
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
