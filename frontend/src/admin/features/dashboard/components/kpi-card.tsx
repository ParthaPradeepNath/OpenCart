import type { Kpi } from "@opencart/shared";

import {
  ArrowDownRight,
  ArrowUpRight,
  ChartColumn,
  Percent,
  ShoppingCart,
  Users,
  X,
} from "@/admin/components/common/icons";
import { Card } from "@/admin/components/ui/card";
import { Skeleton } from "@/admin/components/ui/skeleton";
import { cn } from "@/utils/cn";
import { formatNumber } from "@/admin/utils/format";

const KPI_ICONS = {
  page_views: ChartColumn,
  visitors: Users,
  clicks: Percent,
  orders: ShoppingCart,
} as const;

const KPI_TONES = {
  page_views: "bg-primary-soft text-primary",
  visitors: "bg-violet-soft text-violet",
  clicks: "bg-warning-soft text-warning",
  orders: "bg-success-soft text-success",
} as const;

export function DeltaBadge({ value }: { value: number }) {
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "tabular inline-flex items-center gap-0.5 rounded-[12px] px-1.5 py-0.5 text-[11px] font-semibold",
        up ? "bg-success-soft text-success" : "bg-danger-soft text-danger"
      )}
    >
      <Icon className="size-3" />
      {Math.abs(value).toFixed(1)}%
    </span>
  );
}

export function KpiCard({
  kpi,
  index,
  onRemove,
}: {
  kpi: Kpi;
  index: number;
  onRemove?: () => void;
}) {
  const Icon = KPI_ICONS[kpi.key];
  return (
    <Card
      className="group/kpi animate-rise p-5"
      style={{ animationDelay: `${index * 45}ms` }}
    >
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground text-[12.5px] font-medium">
          {kpi.label}
        </span>
        <span
          className={cn(
            "relative grid size-7 place-items-center rounded-[8px]",
            KPI_TONES[kpi.key]
          )}
        >
          <Icon className="size-4" />
          {onRemove ? (
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Remove ${kpi.label} from dashboard`}
              className="border-border-strong bg-surface text-subtle-foreground shadow-card hover:bg-danger-soft hover:text-danger absolute inset-0 grid place-items-center rounded-[8px] border opacity-0 transition-[opacity,background-color,color] group-hover/kpi:opacity-100 focus-visible:opacity-100"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-2.5">
        <span className="tabular text-[26px] leading-none font-semibold tracking-[-0.02em]">
          {formatNumber(kpi.value)}
        </span>
        <DeltaBadge value={kpi.deltaPct} />
      </div>
      <p className="text-subtle-foreground mt-2 text-[11.5px]">
        vs. <span className="tabular">{formatNumber(kpi.previousValue)}</span>{" "}
        last period
      </p>
    </Card>
  );
}

export function KpiCardSkeleton() {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <Skeleton className="h-3.5 w-20" />
        <Skeleton className="size-7 rounded-[8px]" />
      </div>
      <div className="mt-3 flex items-center gap-2.5">
        <Skeleton className="h-7 w-24" />
        <Skeleton className="h-4 w-14" />
      </div>
      <Skeleton className="mt-2.5 h-3 w-32" />
    </Card>
  );
}
