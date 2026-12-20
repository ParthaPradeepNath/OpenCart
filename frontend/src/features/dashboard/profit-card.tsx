import type { CustomerMix, ProfitSummary } from "@opencart/shared";
import { formatCents, formatCompactCents, CUSTOMER_SEGMENT_LABEL } from "@opencart/shared";
import { ChartColumn, Download, MoreHorizontal, ShoppingBag, Store, Users } from "@/components/icons";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown";
import { cn } from "@/lib/cn";
import { formatDayMonth, formatNumber } from "@/lib/format";
import { useNavigate } from "react-router-dom";
import { toast } from "notch-toast";
import { useMemo } from "react";
import { areaChartOption, EChart, tooltipCard, useChartPalette } from "@/components/charts";
import { DeltaBadge } from "./kpi-card";

const SEGMENT_STYLE = {
  retailer: { icon: ShoppingBag, color: "bg-primary", text: "text-primary", soft: "bg-primary-soft" },
  distributor: { icon: Users, color: "bg-success", text: "text-success", soft: "bg-success-soft" },
  wholesaler: { icon: Store, color: "bg-warning", text: "text-warning", soft: "bg-warning-soft" },
} as const;

type ChartPoint = { month: string; value: number; previous: number; date: string };

function exportProfit(points: ProfitSummary["points"]) {
  const rows: (string | number)[][] = [["Date", "Profit (USD)", "Previous period (USD)"]];
  for (const point of points) rows.push([point.date, (point.valueCents / 100).toFixed(2), (point.previousValueCents / 100).toFixed(2)]);
  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `profit-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function ProfitCard({ profit, customers, loading }: { profit?: ProfitSummary; customers?: CustomerMix[]; loading?: boolean }) {
  const navigate = useNavigate();
  const palette = useChartPalette();
  const data: ChartPoint[] = useMemo(
    () =>
      (profit?.points ?? []).map((point) => ({
        month: point.month,
        value: point.valueCents / 100,
        previous: point.previousValueCents / 100,
        date: point.date,
      })),
    [profit],
  );

  const option = useMemo(
    () =>
      areaChartOption(palette, {
        categories: data.map((point) => point.month),
        series: [
          { key: "previous", label: "Previous period", values: data.map((point) => point.previous), color: palette.borderStrong, dashed: true },
          { key: "value", label: "This period", values: data.map((point) => point.value), color: palette.primary, fill: true },
        ],
        yFormatter: (value) => `$${Math.round(value / 1000)}k`,
        tooltip: (index) => {
          const point = data[index];
          if (!point) return "";
          return tooltipCard(palette, formatDayMonth(point.date), [
            { label: "This period", value: formatCents(point.value * 100), color: palette.primary },
            { label: "Previous", value: formatCents(point.previous * 100), color: palette.borderStrong },
          ]);
        },
      }),
    [palette, data],
  );

  const totalCustomers = (customers ?? []).reduce((sum, item) => sum + item.count, 0);

  return (
    <Card className="animate-rise overflow-hidden">
      <div className="px-5 pt-5">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold tracking-[-0.01em]">Total Profit</h3>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="iconSm" aria-label="Profit card options">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onSelect={() => navigate("/analytics")}>
                <ChartColumn />
                View in Analytics
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  if (!profit?.points.length) {
                    toast.error("Profit data is still loading");
                    return;
                  }
                  exportProfit(profit.points);
                  toast.success("Profit exported as CSV");
                }}
              >
                <Download />
                Export profit CSV
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-[30px] font-semibold leading-none tracking-[-0.03em] tabular">
            {formatCompactCents(profit?.totalCents ?? 0)}
          </span>
          <DeltaBadge value={profit?.deltaPct ?? 0} />
          <span className="text-[11.5px] text-subtle-foreground">
            vs. <span className="tabular">{formatCompactCents(profit?.previousTotalCents ?? 0)}</span> last period
          </span>
        </div>
      </div>

      <div className="mt-4 w-full">
        {loading ? (
          <div className="skeleton mx-5 h-[180px] rounded-xl" />
        ) : (
          <EChart option={option} height={196} ariaLabel="Profit by day compared with the previous period" />
        )}
      </div>

      <CardContent className="mt-1 border-t border-border pt-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[13px] font-semibold">Customers</p>
          <span className="text-[11.5px] text-subtle-foreground">
            <span className="font-medium text-foreground tabular">{formatNumber(totalCustomers)}</span> total
          </span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {(customers ?? []).map((item) => {
            const style = SEGMENT_STYLE[item.segment];
            const Icon = style.icon;
            const share = totalCustomers === 0 ? 0 : Math.round((item.count / totalCustomers) * 100);
            return (
              <div key={item.segment} className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className={cn("grid size-6 shrink-0 place-items-center rounded-[7px]", style.soft, style.text)}>
                    <Icon className="size-3.5" />
                  </span>
                  <span className="truncate text-[16px] font-semibold tracking-[-0.02em] tabular">{formatNumber(item.count)}</span>
                </div>
                <p className="mt-1.5 truncate text-[11.5px] text-muted-foreground">{CUSTOMER_SEGMENT_LABEL[item.segment]}</p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div className={cn("h-full rounded-full transition-[width] duration-500", style.color)} style={{ width: `${share}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
