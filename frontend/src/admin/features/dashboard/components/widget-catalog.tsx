import type { ComponentType, SVGProps } from "react";

import type { DashboardSummary, KpiKey } from "@opencart/shared";
import {
  CUSTOMER_SEGMENT_LABEL,
  CUSTOMER_SEGMENTS,
  formatCents,
  formatCompactCents,
} from "@opencart/shared";

import {
  ChartColumn,
  ChartPie,
  LayoutDashboard,
  Percent,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Users,
} from "@/admin/components/common/icons";
import { Skeleton } from "@/admin/components/ui/skeleton";
import { cn } from "@/utils/cn";
import { formatCompact, formatNumber } from "@/admin/utils/format";

type Art = "stats" | "grid" | "stat" | "spark" | "bars" | "list" | "meter";

export type WidgetDefinition = {
  id: string;
  title: string;
  description: string;
  tag: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  accent: string;
  soft: string;
  bar: string;
  art: Art;
  core?: KpiKey;
};

const CORE_WIDGETS: WidgetDefinition[] = [
  {
    id: "kpi-page_views",
    core: "page_views",
    title: "Page Views",
    description:
      "Storefront page views in the selected range, with period-over-period movement.",
    tag: "Traffic",
    icon: ChartColumn,
    accent: "text-primary",
    soft: "bg-primary-soft",
    bar: "bg-primary",
    art: "stats",
  },
  {
    id: "kpi-visitors",
    core: "visitors",
    title: "Visitors",
    description:
      "Unique visitors browsing your store, compared with the previous period.",
    tag: "Audience",
    icon: Users,
    accent: "text-violet",
    soft: "bg-violet-soft",
    bar: "bg-violet",
    art: "stat",
  },
  {
    id: "kpi-clicks",
    core: "clicks",
    title: "Clicks",
    description:
      "Product and link clicks from your storefront in the selected range.",
    tag: "Engagement",
    icon: Percent,
    accent: "text-warning",
    soft: "bg-warning-soft",
    bar: "bg-warning",
    art: "bars",
  },
  {
    id: "kpi-orders",
    core: "orders",
    title: "Orders",
    description:
      "Orders placed in the range, with the change against the previous period.",
    tag: "Sales",
    icon: ShoppingCart,
    accent: "text-success",
    soft: "bg-success-soft",
    bar: "bg-success",
    art: "grid",
  },
];

const OPTIONAL_WIDGETS: WidgetDefinition[] = [
  {
    id: "traffic",
    title: "Traffic Overview",
    description:
      "Page views, unique visitors and clicks for the selected range, with period-over-period movement.",
    tag: "Audience Insights",
    icon: ChartPie,
    accent: "text-primary",
    soft: "bg-primary-soft",
    bar: "bg-primary",
    art: "stats",
  },
  {
    id: "overview",
    title: "Dashboard Overview",
    description:
      "View key business metrics and performance trends in one place.",
    tag: "Performance",
    icon: LayoutDashboard,
    accent: "text-violet",
    soft: "bg-violet-soft",
    bar: "bg-violet",
    art: "grid",
  },
  {
    id: "orders",
    title: "Orders Performance",
    description:
      "Monitor order volume and how much of your traffic is converting into paid orders.",
    tag: "Operations",
    icon: ChartColumn,
    accent: "text-success",
    soft: "bg-success-soft",
    bar: "bg-success",
    art: "stat",
  },
  {
    id: "trend",
    title: "Trend Analysis",
    description:
      "Follow profit movement across the range and compare it with the previous period.",
    tag: "Strategy",
    icon: TrendingUp,
    accent: "text-warning",
    soft: "bg-warning-soft",
    bar: "bg-warning",
    art: "spark",
  },
  {
    id: "segments",
    title: "Customer Segmentation",
    description:
      "Compare retailers, distributors and wholesalers by how much of your customer base they make up.",
    tag: "Audience",
    icon: Users,
    accent: "text-primary",
    soft: "bg-primary-soft",
    bar: "bg-primary",
    art: "bars",
  },
  {
    id: "bestsellers",
    title: "Best Sellers",
    description:
      "Your top products by units sold and revenue inside the selected range.",
    tag: "Merchandising",
    icon: ShoppingBag,
    accent: "text-violet",
    soft: "bg-violet-soft",
    bar: "bg-violet",
    art: "list",
  },
  {
    id: "retention",
    title: "Repeat Customer Rate",
    description:
      "Share of customers who came back for a second order, measured against your target.",
    tag: "Retention",
    icon: Sparkles,
    accent: "text-success",
    soft: "bg-success-soft",
    bar: "bg-success",
    art: "meter",
  },
];

export const WIDGETS: WidgetDefinition[] = [
  ...CORE_WIDGETS,
  ...OPTIONAL_WIDGETS,
];

export const WIDGET_MAP = Object.fromEntries(
  WIDGETS.map((widget) => [widget.id, widget])
) as Record<string, WidgetDefinition>;

export function coreWidgetId(key: KpiKey): string {
  return `kpi-${key}`;
}

export function WidgetPreview({
  widget,
  size = "md",
}: {
  widget: WidgetDefinition;
  size?: "md" | "sm";
}) {
  return (
    <span
      className={cn(
        "bg-surface-muted grid shrink-0 place-items-center rounded-[16px]",
        size === "md" ? "size-[84px]" : "size-11 rounded-[12px]"
      )}
      aria-hidden
    >
      <span
        className={cn(
          "border-border/70 bg-surface text-primary grid place-items-center rounded-[13px] border shadow-[0_8px_18px_-12px_rgba(16,24,40,0.35)]",
          widget.accent,
          size === "md" ? "size-[62px]" : "size-8 rounded-[9px]"
        )}
      >
        <PreviewArt widget={widget} small={size === "sm"} />
      </span>
    </span>
  );
}

function PreviewArt({
  widget,
  small,
}: {
  widget: WidgetDefinition;
  small: boolean;
}) {
  if (small) {
    const Icon = widget.icon;
    return <Icon className="size-4" />;
  }

  switch (widget.art) {
    case "stats":
      return (
        <span className="flex items-end gap-[3px]">
          <span className="bg-border-strong h-3 w-[5px] rounded-full" />
          <span className="bg-border-strong h-6 w-[5px] rounded-full" />
          <span className={cn("h-9 w-[5px] rounded-full", widget.bar)} />
          <span className="bg-border-strong h-5 w-[5px] rounded-full" />
        </span>
      );
    case "grid":
      return (
        <span className="grid grid-cols-2 gap-[3px]">
          <span
            className={cn(
              "size-[15px] rounded-[4px]",
              widget.bar,
              "opacity-90"
            )}
          />
          <span className="bg-border-strong size-[15px] rounded-[4px]" />
          <span className="bg-border-strong size-[15px] rounded-[4px]" />
          <span
            className={cn("size-[15px] rounded-[4px] opacity-40", widget.bar)}
          />
        </span>
      );
    case "stat":
      return (
        <span className="flex flex-col items-center gap-1">
          <span className="tabular text-[15px] leading-none font-semibold tracking-[-0.02em]">
            1,682
          </span>
          <span
            className={cn(
              "rounded-full px-1.5 py-[1px] text-[8px] font-semibold",
              widget.soft,
              widget.accent
            )}
          >
            +12.4%
          </span>
        </span>
      );
    case "spark":
      return (
        <svg viewBox="0 0 44 30" className="w-[42px]" aria-hidden>
          <defs>
            <linearGradient
              id={`preview-${widget.id}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="0%"
                className="text-warning"
                stopColor="currentColor"
                stopOpacity={0.22}
              />
              <stop
                offset="100%"
                className="text-warning"
                stopColor="currentColor"
                stopOpacity={0}
              />
            </linearGradient>
          </defs>
          <path
            d="M2 24 L12 18 L21 21 L31 11 L42 5 L42 30 L2 30 Z"
            fill={`url(#preview-${widget.id})`}
          />
          <path
            d="M2 24 L12 18 L21 21 L31 11 L42 5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="42" cy="5" r="2.2" fill="currentColor" />
        </svg>
      );
    case "bars":
      return (
        <span className="flex w-[38px] flex-col gap-[5px]">
          <span className={cn("h-[6px] w-full rounded-full", widget.bar)} />
          <span className="bg-border-strong h-[6px] w-[68%] rounded-full" />
          <span className="bg-border-strong h-[6px] w-[42%] rounded-full" />
        </span>
      );
    case "list":
      return (
        <span className="flex w-[38px] flex-col gap-[5px]">
          {[100, 78, 58].map((width, index) => (
            <span key={width} className="flex items-center gap-1">
              <span
                className={cn(
                  "size-[5px] shrink-0 rounded-full",
                  index === 0 ? widget.bar : "bg-border-strong"
                )}
              />
              <span
                className="bg-border-strong h-[5px] rounded-full"
                style={{ width: `${width}%` }}
              />
            </span>
          ))}
        </span>
      );
    case "meter":
      return (
        <svg viewBox="0 0 36 36" className="w-[34px]" aria-hidden>
          <circle
            cx="18"
            cy="18"
            r="13"
            fill="none"
            strokeWidth={4}
            className="stroke-border-strong"
            opacity={0.7}
          />
          <circle
            cx="18"
            cy="18"
            r="13"
            fill="none"
            strokeWidth={4}
            strokeLinecap="round"
            strokeDasharray="58 82"
            transform="rotate(-90 18 18)"
            className={cn("stroke-current", widget.accent)}
          />
        </svg>
      );
  }
}

function statOf(
  data: DashboardSummary | undefined,
  key: "page_views" | "visitors" | "clicks" | "orders"
) {
  return data?.kpis.find((kpi) => kpi.key === key);
}

function TileSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, index) => (
        <Skeleton
          key={index}
          className={cn("h-3 rounded-[12px]", index === 0 ? "w-1/2" : "w-full")}
        />
      ))}
    </div>
  );
}

function TileStat({
  label,
  value,
  delta,
}: {
  label: string;
  value: string;
  delta?: number;
}) {
  return (
    <div className="min-w-0">
      <p className="text-subtle-foreground truncate text-[10.5px] font-medium tracking-[0.05em] uppercase">
        {label}
      </p>
      <p className="tabular mt-1 truncate text-[19px] leading-none font-semibold tracking-[-0.02em]">
        {value}
      </p>
      {delta === undefined ? null : (
        <p
          className={cn(
            "tabular mt-1.5 text-[11px] font-semibold",
            delta >= 0 ? "text-success" : "text-danger"
          )}
        >
          {delta >= 0 ? "+" : ""}
          {delta.toFixed(1)}%
        </p>
      )}
    </div>
  );
}

function sparkPath(
  points: DashboardSummary["profit"]["points"],
  width: number,
  height: number
) {
  if (points.length === 0) return { line: "", area: "" };
  const values = points.map((point) => point.valueCents);
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = max - min || 1;
  const coords = values.map((value, index) => {
    const x = (index / Math.max(values.length - 1, 1)) * width;
    const y = height - ((value - min) / span) * height;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return {
    line: `M${coords.join(" L")}`,
    area: `M0,${height} L${coords.join(" L")} L${width},${height} Z`,
  };
}

export function WidgetTileBody({
  widgetId,
  data,
  loading,
}: {
  widgetId: string;
  data?: DashboardSummary;
  loading?: boolean;
}) {
  if (loading || !data) {
    switch (widgetId) {
      case "trend":
        return <Skeleton className="h-[62px] w-full rounded-[20px]" />;
      case "segments":
        return <TileSkeleton rows={3} />;
      case "bestsellers":
        return <TileSkeleton rows={3} />;
      case "retention":
        return (
          <div className="flex items-center gap-4">
            <Skeleton className="size-[68px] rounded-full" />
            <TileSkeleton rows={2} />
          </div>
        );
      default:
        return (
          <div className="grid grid-cols-3 gap-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <TileSkeleton key={index} rows={2} />
            ))}
          </div>
        );
    }
  }

  switch (widgetId) {
    case "traffic": {
      const views = statOf(data, "page_views");
      const visitors = statOf(data, "visitors");
      const clicks = statOf(data, "clicks");
      return (
        <div className="grid grid-cols-3 gap-3">
          <TileStat
            label="Views"
            value={formatCompact(views?.value ?? 0)}
            delta={views?.deltaPct}
          />
          <TileStat
            label="Visitors"
            value={formatCompact(visitors?.value ?? 0)}
            delta={visitors?.deltaPct}
          />
          <TileStat
            label="Clicks"
            value={formatCompact(clicks?.value ?? 0)}
            delta={clicks?.deltaPct}
          />
        </div>
      );
    }
    case "overview": {
      const orders = statOf(data, "orders");
      const visitors = statOf(data, "visitors");
      return (
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          <TileStat
            label="Visitors"
            value={formatCompact(visitors?.value ?? 0)}
            delta={visitors?.deltaPct}
          />
          <TileStat
            label="Orders"
            value={formatCompact(orders?.value ?? 0)}
            delta={orders?.deltaPct}
          />
          <TileStat
            label="Profit"
            value={formatCompactCents(data.profit.totalCents)}
            delta={data.profit.deltaPct}
          />
          <TileStat
            label="Repeat rate"
            value={`${data.repeatCustomerRate.ratePct}%`}
          />
        </div>
      );
    }
    case "orders": {
      const orders = statOf(data, "orders");
      const visitors = statOf(data, "visitors");
      const conversion = visitors?.value
        ? ((orders?.value ?? 0) / visitors.value) * 100
        : 0;
      return (
        <div className="flex items-end justify-between gap-4">
          <TileStat
            label="Orders"
            value={formatNumber(orders?.value ?? 0)}
            delta={orders?.deltaPct}
          />
          <div className="text-right">
            <p className="text-subtle-foreground text-[10.5px] font-medium tracking-[0.05em] uppercase">
              Conversion
            </p>
            <p className="tabular mt-1 text-[19px] leading-none font-semibold tracking-[-0.02em]">
              {conversion.toFixed(1)}%
            </p>
          </div>
        </div>
      );
    }
    case "trend": {
      const { line, area } = sparkPath(data.profit.points, 100, 100);
      return (
        <div>
          <div className="flex items-end justify-between gap-3">
            <TileStat
              label="Total profit"
              value={formatCompactCents(data.profit.totalCents)}
              delta={data.profit.deltaPct}
            />
            <span className="text-subtle-foreground text-[10.5px]">
              {data.profit.comparisonLabel}
            </span>
          </div>
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="text-warning mt-3 h-[52px] w-full"
            aria-hidden
          >
            <defs>
              <linearGradient
                id={`tile-trend-${widgetId}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="currentColor" stopOpacity={0.24} />
                <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
              </linearGradient>
            </defs>
            <path d={area} fill={`url(#tile-trend-${widgetId})`} />
            <path
              d={line}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>
      );
    }
    case "segments": {
      const total =
        data.customers.reduce((sum, item) => sum + item.count, 0) || 1;
      const tones: Record<string, string> = {
        retailer: "bg-primary",
        distributor: "bg-success",
        wholesaler: "bg-warning",
      };
      return (
        <div className="space-y-3">
          {CUSTOMER_SEGMENTS.map((segment) => {
            const count =
              data.customers.find((item) => item.segment === segment)?.count ??
              0;
            const share = Math.round((count / total) * 100);
            return (
              <div key={segment}>
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="text-muted-foreground font-medium">
                    {CUSTOMER_SEGMENT_LABEL[segment]}
                  </span>
                  <span className="tabular text-subtle-foreground">
                    {formatNumber(count)} · {share}%
                  </span>
                </div>
                <div className="bg-surface-muted mt-1.5 h-1.5 overflow-hidden rounded-full">
                  <div
                    className={cn("h-full rounded-full", tones[segment])}
                    style={{ width: `${Math.max(share, 2)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      );
    }
    case "bestsellers":
      return (
        <ol className="space-y-2.5">
          {data.bestSellers.slice(0, 3).map((item, index) => (
            <li key={item.productId} className="flex items-center gap-2.5">
              <span className="bg-surface-muted text-muted-foreground tabular grid size-5 shrink-0 place-items-center rounded-[6px] text-[10.5px] font-semibold">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-[12px] font-medium">
                {item.name}
              </span>
              <span className="text-subtle-foreground tabular shrink-0 text-[11px]">
                {formatCents(item.revenueCents)}
              </span>
            </li>
          ))}
        </ol>
      );
    case "retention": {
      const rate = data.repeatCustomerRate.ratePct;
      const target = data.repeatCustomerRate.targetPct;
      const circumference = 2 * Math.PI * 26;
      return (
        <div className="flex items-center gap-4">
          <svg viewBox="0 0 64 64" className="size-[68px] shrink-0" aria-hidden>
            <circle
              cx="32"
              cy="32"
              r="26"
              fill="none"
              strokeWidth={6}
              className="stroke-surface-muted"
            />
            <circle
              cx="32"
              cy="32"
              r="26"
              fill="none"
              strokeWidth={6}
              strokeLinecap="round"
              strokeDasharray={`${(rate / 100) * circumference} ${circumference}`}
              transform="rotate(-90 32 32)"
              className="stroke-success"
            />
            <text
              x="32"
              y="37"
              textAnchor="middle"
              className="fill-[var(--foreground)]"
              style={{ fontSize: 13, fontWeight: 600 }}
            >
              {rate}%
            </text>
          </svg>
          <div>
            <p className="text-[12.5px] font-medium">Repeat buyers</p>
            <p className="text-muted-foreground mt-0.5 text-[11.5px]">
              {rate >= target
                ? "Above"
                : `${Math.max(target - rate, 0)} points below`}{" "}
              the {target}% target
            </p>
          </div>
        </div>
      );
    }
    default:
      return null;
  }
}
