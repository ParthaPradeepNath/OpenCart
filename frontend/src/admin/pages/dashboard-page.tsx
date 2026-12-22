import { useMemo, useState } from "react";

import type { DashboardSummary } from "@opencart/shared";
import { toast } from "@/lib/toast";

import {
  ChevronDown,
  Download,
  SlidersHorizontal,
} from "@/admin/components/common/icons";
import { Button } from "@/admin/components/ui/button";
import { DateRangePicker } from "@/admin/components/ui/date-picker";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/admin/components/ui/dropdown";
import { AddWidgetDrawer } from "@/admin/features/dashboard/components/add-widget-drawer";
import { AiAssistant } from "@/admin/features/dashboard/components/ai-assistant";
import { BestSellers } from "@/admin/features/dashboard/components/best-sellers";
import {
  KpiCard,
  KpiCardSkeleton,
} from "@/admin/features/dashboard/components/kpi-card";
import { ProfitCard } from "@/admin/features/dashboard/components/profit-card";
import { RepeatRate } from "@/admin/features/dashboard/components/repeat-rate";
import { WeeklyActivity } from "@/admin/features/dashboard/components/weekly-activity";
import { coreWidgetId } from "@/admin/features/dashboard/components/widget-catalog";
import {
  useWidgetDnd,
  WidgetDndProvider,
} from "@/admin/features/dashboard/components/widget-dnd";
import { WidgetStrip } from "@/admin/features/dashboard/components/widget-strip";
import {
  type RangeState,
  useDashboardSummary,
} from "@/admin/features/dashboard/hooks/use-dashboard";
import { useUiStore } from "@/admin/stores/ui-store";
import { formatDate } from "@/admin/utils/format";

const PRESETS: { value: RangeState["preset"]; label: string }[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "12m", label: "Last 12 months" },
];

function KpiRow({
  data,
  loading,
}: {
  data?: DashboardSummary;
  loading: boolean;
}) {
  const removedCards = useUiStore((state) => state.removedCards);
  const removeCard = useUiStore((state) => state.removeCard);
  const { drag } = useWidgetDnd();

  const pending =
    drag?.origin === "catalog" && drag.active && drag.widget.core
      ? drag.widget
      : null;
  const showPlaceholder = pending ? removedCards.includes(pending.id) : false;

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <KpiCardSkeleton key={index} />
        ))}
      </div>
    );
  }

  const kpis = (data?.kpis ?? []).filter(
    (kpi) => !removedCards.includes(coreWidgetId(kpi.key))
  );
  if (kpis.length === 0 && !showPlaceholder) return null;

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {kpis.map((kpi, index) => (
        <KpiCard
          key={kpi.key}
          kpi={kpi}
          index={index}
          onRemove={() => {
            removeCard(coreWidgetId(kpi.key));
            toast(`${kpi.label} removed from dashboard`, { duration: 2600 });
          }}
        />
      ))}
      {pending && showPlaceholder ? (
        <div className="border-primary/50 bg-primary-soft/40 grid min-h-[126px] place-items-center rounded-[16px] border border-dashed px-4 text-center">
          <div>
            <p className="text-primary text-[12.5px] font-medium">
              Drop to add {pending.title}
            </p>
            <p className="text-muted-foreground mt-0.5 text-[11px]">
              It returns to the KPI row.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows
    .map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
    )
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function DashboardPage() {
  const [range, setRange] = useState<RangeState>({ preset: "30d" });
  const [widgetDialogOpen, setWidgetDialogOpen] = useState(false);
  const { data, isLoading, isError, refetch } = useDashboardSummary(range);

  const isCustomRange = Boolean(range.from && range.to);
  const presetLabel = isCustomRange
    ? "Custom range"
    : (PRESETS.find((preset) => preset.value === range.preset)?.label ??
      "Last 30 days");

  const exportCsv = () => {
    if (!data) {
      toast.error("Nothing to export yet");
      return;
    }
    const rows: (string | number)[][] = [
      ["Metric", "Value", "Previous", "Delta %"],
    ];
    for (const kpi of data.kpis)
      rows.push([kpi.label, kpi.value, kpi.previousValue, kpi.deltaPct]);
    rows.push([
      "Total profit (cents)",
      data.profit.totalCents,
      data.profit.previousTotalCents,
      data.profit.deltaPct,
    ]);
    rows.push([]);
    rows.push(["Product", "SKU", "Units sold", "Revenue (cents)", "Rating"]);
    for (const item of data.bestSellers)
      rows.push([
        item.name,
        item.sku,
        item.unitsSold,
        item.revenueCents,
        item.rating,
      ]);
    downloadCsv(
      `dashboard-${isCustomRange ? `${range.from}_${range.to}` : range.preset}-${new Date().toISOString().slice(0, 10)}.csv`,
      rows
    );
    toast.success("Dashboard exported as CSV");
  };

  const rangeLabel = useMemo(() => {
    if (!data) return "—";
    return `${formatDate(data.range.from, { year: undefined })} – ${formatDate(data.range.to)}`;
  }, [data]);

  return (
    <WidgetDndProvider>
      <div className="flex flex-col gap-5 p-4 md:p-6" data-widget-board>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[22px] font-semibold tracking-[-0.02em]">
              Dashboard
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <DateRangePicker
              value={{ from: range.from, to: range.to }}
              label={rangeLabel}
              presets={PRESETS}
              activePreset={!isCustomRange ? range.preset : undefined}
              onPresetSelect={(preset) =>
                setRange({ preset: preset as RangeState["preset"] })
              }
              onChange={(next) =>
                setRange((current) => ({
                  preset: current.preset,
                  from: next.from,
                  to: next.to,
                }))
              }
            />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="secondary"
                  size="sm"
                  className="bg-surface h-9 gap-1.5"
                >
                  {presetLabel}
                  <ChevronDown className="text-subtle-foreground size-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {PRESETS.map((preset) => (
                  <DropdownMenuItem
                    key={preset.value}
                    onSelect={() => setRange({ preset: preset.value })}
                  >
                    {preset.label}
                    {!isCustomRange && range.preset === preset.value ? (
                      <span className="bg-primary ml-auto size-1.5 rounded-full" />
                    ) : null}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              variant="secondary"
              size="sm"
              className="bg-surface h-9 gap-1.5"
              onClick={() => setWidgetDialogOpen(true)}
            >
              <SlidersHorizontal className="text-muted-foreground size-4" />
              Add widget
            </Button>

            <Button
              variant="primary"
              size="sm"
              className="h-9 gap-1.5"
              onClick={exportCsv}
            >
              <Download className="size-4" />
              Export
            </Button>
          </div>
        </div>

        {isError ? (
          <div className="border-danger/30 bg-danger-soft flex items-center justify-between rounded-[12px] border px-4 py-3">
            <p className="text-danger text-[13px] font-medium">
              Couldn’t load the dashboard.
            </p>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void refetch()}
            >
              Retry
            </Button>
          </div>
        ) : null}

        <KpiRow data={data} loading={isLoading || !data} />

        <WidgetStrip data={data} loading={isLoading || !data} />

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-4">
            <ProfitCard
              profit={data?.profit}
              customers={data?.customers}
              loading={isLoading}
            />
            <BestSellers items={data?.bestSellers} loading={isLoading} />
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <WeeklyActivity
              data={data?.weekdayActivity}
              peakWeekday={data?.peakWeekday}
              loading={isLoading}
            />
            <RepeatRate
              ratePct={data?.repeatCustomerRate.ratePct}
              targetPct={data?.repeatCustomerRate.targetPct}
              loading={isLoading}
            />
            <AiAssistant />
          </div>
        </div>

        <AddWidgetDrawer
          open={widgetDialogOpen}
          onOpenChange={setWidgetDialogOpen}
        />
      </div>
    </WidgetDndProvider>
  );
}
