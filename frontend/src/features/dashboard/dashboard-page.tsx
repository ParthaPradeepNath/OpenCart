import type { DashboardSummary } from "@opencart/shared";
import { useMemo, useState } from "react";
import { Calendar, ChevronDown, Download, Plus, SlidersHorizontal } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { useUiStore } from "@/lib/ui-store";
import { toast } from "notch-toast";
import { AddWidgetDrawer } from "./add-widget-drawer";
import { AiAssistant } from "./ai-assistant";
import { BestSellers } from "./best-sellers";
import { KpiCard, KpiCardSkeleton } from "./kpi-card";
import { ProfitCard } from "./profit-card";
import { RepeatRate } from "./repeat-rate";
import { useDashboardSummary, type RangeState } from "./use-dashboard";
import { WeeklyActivity } from "./weekly-activity";
import { coreWidgetId } from "./widget-catalog";
import { WidgetStrip } from "./widget-strip";
import { useWidgetDnd, WidgetDndProvider } from "./widget-dnd";

const PRESETS: { value: RangeState["preset"]; label: string }[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "12m", label: "Last 12 months" },
];

function KpiRow({ data, loading }: { data?: DashboardSummary; loading: boolean }) {
  const removedCards = useUiStore((state) => state.removedCards);
  const removeCard = useUiStore((state) => state.removeCard);
  const { drag } = useWidgetDnd();

  const pending = drag?.origin === "catalog" && drag.active && drag.widget.core ? drag.widget : null;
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

  const kpis = (data?.kpis ?? []).filter((kpi) => !removedCards.includes(coreWidgetId(kpi.key)));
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
        <div className="grid min-h-[126px] place-items-center rounded-[16px] border border-dashed border-primary/50 bg-primary-soft/40 px-4 text-center">
          <div>
            <p className="text-[12.5px] font-medium text-primary">Drop to add {pending.title}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">It returns to the KPI row.</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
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

  const presetLabel = PRESETS.find((preset) => preset.value === range.preset)?.label ?? "Last 30 days";

  const exportCsv = () => {
    if (!data) {
      toast.error("Nothing to export yet");
      return;
    }
    const rows: (string | number)[][] = [["Metric", "Value", "Previous", "Delta %"]];
    for (const kpi of data.kpis) rows.push([kpi.label, kpi.value, kpi.previousValue, kpi.deltaPct]);
    rows.push(["Total profit (cents)", data.profit.totalCents, data.profit.previousTotalCents, data.profit.deltaPct]);
    rows.push([]);
    rows.push(["Product", "SKU", "Units sold", "Revenue (cents)", "Rating"]);
    for (const item of data.bestSellers) rows.push([item.name, item.sku, item.unitsSold, item.revenueCents, item.rating]);
    downloadCsv(`dashboard-${range.preset}-${new Date().toISOString().slice(0, 10)}.csv`, rows);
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
            <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Dashboard</h1>
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">Your store at a glance — sales, traffic and customers.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="secondary" size="sm" className="h-9 gap-2 bg-surface">
                  <Calendar className="size-4 text-muted-foreground" />
                  <span className="text-[12.5px] font-medium">{rangeLabel}</span>
                  <ChevronDown className="size-3.5 text-subtle-foreground" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[240px]">
                <p className="px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-subtle-foreground">Date range</p>
                {PRESETS.map((preset) => (
                  <DropdownMenuItem
                    key={preset.value}
                    onSelect={() => setRange({ preset: preset.value })}
                    className={cn(range.preset === preset.value && "bg-primary-soft text-primary")}
                  >
                    {preset.label}
                  </DropdownMenuItem>
                ))}
              </PopoverContent>
            </Popover>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" size="sm" className="h-9 gap-1.5 bg-surface">
                  {presetLabel}
                  <ChevronDown className="size-3.5 text-subtle-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {PRESETS.map((preset) => (
                  <DropdownMenuItem key={preset.value} onSelect={() => setRange({ preset: preset.value })}>
                    {preset.label}
                    {range.preset === preset.value ? <span className="ml-auto size-1.5 rounded-full bg-primary" /> : null}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <Button variant="secondary" size="sm" className="h-9 gap-1.5 bg-surface" onClick={() => setWidgetDialogOpen(true)}>
              <SlidersHorizontal className="size-4 text-muted-foreground" />
              Add widget
            </Button>

            <Button variant="primary" size="sm" className="h-9 gap-1.5" onClick={exportCsv}>
              <Download className="size-4" />
              Export
            </Button>
          </div>
        </div>

        {isError ? (
          <div className="flex items-center justify-between rounded-[12px] border border-danger/30 bg-danger-soft px-4 py-3">
            <p className="text-[13px] font-medium text-danger">Couldn’t load the dashboard.</p>
            <Button size="sm" variant="secondary" onClick={() => void refetch()}>
              Retry
            </Button>
          </div>
        ) : null}

        <KpiRow data={data} loading={isLoading || !data} />

        <WidgetStrip data={data} loading={isLoading || !data} />

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-4">
            <ProfitCard profit={data?.profit} customers={data?.customers} loading={isLoading} />
            <BestSellers items={data?.bestSellers} loading={isLoading} />
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <WeeklyActivity data={data?.weekdayActivity} peakWeekday={data?.peakWeekday} loading={isLoading} />
            <RepeatRate ratePct={data?.repeatCustomerRate.ratePct} targetPct={data?.repeatCustomerRate.targetPct} loading={isLoading} />
            <AiAssistant />
          </div>
        </div>

        <AddWidgetDrawer open={widgetDialogOpen} onOpenChange={setWidgetDialogOpen} />

        <div className="flex items-center justify-center gap-2 pb-2 pt-1 text-[11px] text-subtle-foreground">
          <Plus className="size-3" />
          Add widgets from Add widget and drag their handle to reorder.
        </div>
      </div>
    </WidgetDndProvider>
  );
}
