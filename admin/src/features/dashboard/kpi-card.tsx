import type { Kpi } from "@opencart/shared";
import { ArrowDownRight, ArrowUpRight, ChartColumn, Percent, ShoppingCart, Users, X } from "@/components/icons";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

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
        "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular",
        up ? "bg-success-soft text-success" : "bg-danger-soft text-danger",
      )}
    >
      <Icon className="size-3" />
      {Math.abs(value).toFixed(1)}%
    </span>
  );
}

export function KpiCard({ kpi, index, onRemove }: { kpi: Kpi; index: number; onRemove?: () => void }) {
  const Icon = KPI_ICONS[kpi.key];
  return (
    <Card className="group/kpi animate-rise p-5" style={{ animationDelay: `${index * 45}ms` }}>
      <div className="flex items-center justify-between">
        <span className="text-[12.5px] font-medium text-muted-foreground">{kpi.label}</span>
        <span className={cn("relative grid size-7 place-items-center rounded-[8px]", KPI_TONES[kpi.key])}>
          <Icon className="size-4" />
          {onRemove ? (
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Remove ${kpi.label} from dashboard`}
              className="absolute inset-0 grid place-items-center rounded-[8px] border border-border-strong bg-surface text-subtle-foreground opacity-0 shadow-card transition-[opacity,background-color,color] hover:bg-danger-soft hover:text-danger focus-visible:opacity-100 group-hover/kpi:opacity-100"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-2.5">
        <span className="text-[26px] font-semibold leading-none tracking-[-0.02em] tabular">{formatNumber(kpi.value)}</span>
        <DeltaBadge value={kpi.deltaPct} />
      </div>
      <p className="mt-2 text-[11.5px] text-subtle-foreground">
        vs. <span className="tabular">{formatNumber(kpi.previousValue)}</span> last period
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
