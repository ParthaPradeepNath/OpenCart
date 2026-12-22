import { useMemo } from "react";
import { useNavigate } from "react-router-dom";

import type { CustomerMix, ProfitSummary } from "@opencart/shared";
import {
  CUSTOMER_SEGMENT_LABEL,
  formatCents,
  formatCompactCents,
  formatCompactMoney,
} from "@opencart/shared";
import { toast } from "notch-toast";

import {
  areaChartOption,
  EChart,
  tooltipCard,
  useChartPalette,
} from "@/admin/components/charts";
import {
  ChartColumn,
  Download,
  MoreHorizontal,
  ShoppingBag,
  Store,
  Users,
} from "@/admin/components/common/icons";
import { Button } from "@/admin/components/ui/button";
import { Card } from "@/admin/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/admin/components/ui/dropdown";
import { cn } from "@/utils/cn";
import { formatIsoDay, formatNumber } from "@/admin/utils/format";

import { DeltaBadge } from "./kpi-card";

const SEGMENT_STYLE = {
  retailer: {
    icon: ShoppingBag,
    text: "text-primary",
    bar: "linear-gradient(90deg, #3b5bfd, #93a5ff)",
  },
  distributor: {
    icon: Users,
    text: "text-success",
    bar: "linear-gradient(90deg, #2f8f4e, #8fd0a3)",
  },
  wholesaler: {
    icon: Store,
    text: "text-warning",
    bar: "linear-gradient(90deg, #f97316, #fbbf24)",
  },
} as const;

type ChartPoint = {
  month: string;
  value: number;
  previous: number;
  date: string;
};

function dayMonth(date: string) {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return date;
  return `${parsed.getUTCDate()} ${parsed.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" })}`;
}

function exportProfit(points: ProfitSummary["points"]) {
  const rows: (string | number)[][] = [
    ["Date", "Profit (INR)", "Previous period (INR)"],
  ];
  for (const point of points)
    rows.push([
      point.date,
      (point.valueCents / 100).toFixed(2),
      (point.previousValueCents / 100).toFixed(2),
    ]);
  const csv = rows
    .map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
    )
    .join("\n");
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `profit-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function ProfitCard({
  profit,
  customers,
  loading,
}: {
  profit?: ProfitSummary;
  customers?: CustomerMix[];
  loading?: boolean;
}) {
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
    [profit]
  );

  const option = useMemo(
    () =>
      areaChartOption(palette, {
        categories: data.map((point) => dayMonth(point.date)),
        series: [
          {
            key: "previous",
            label: "Previous period",
            values: data.map((point) => point.previous),
            color: palette.borderStrong,
            dashed: true,
          },
          {
            key: "value",
            label: "This period",
            values: data.map((point) => point.value),
            color: palette.primary,
            fill: true,
          },
        ],
        yFormatter: (value) => (value === 0 ? "0" : formatCompactMoney(value)),
        tooltip: (index) => {
          const point = data[index];
          if (!point) return "";
          return tooltipCard(
            palette,
            formatIsoDay(point.date),
            [
              {
                label: "this month",
                value: formatCents(Math.round(point.value) * 100),
                color: palette.primary,
              },
              {
                label: "last month",
                value: formatCents(Math.round(point.previous) * 100),
                color: palette.borderStrong,
                dash: true,
              },
            ],
            { titleBold: true, indicator: "line", inline: true }
          );
        },
      }),
    [palette, data]
  );

  return (
    <Card className="animate-rise overflow-hidden">
      <div className="flex flex-col gap-4 p-5 pb-4 lg:flex-row lg:items-stretch lg:gap-6">
        <div className="flex w-full shrink-0 flex-col lg:w-[260px]">
          <h3 className="text-[19px] font-semibold tracking-[-0.02em]">
            Total Profit
          </h3>
          <div className="mt-5 lg:mt-auto">
            <p className="tabular text-[42px] leading-none font-semibold tracking-[-0.035em]">
              {formatCompactCents(profit?.totalCents ?? 0)}
            </p>
            <div className="mt-3 flex items-center gap-2.5">
              <DeltaBadge value={profit?.deltaPct ?? 0} />
              <span className="text-muted-foreground text-[13px]">
                vs. last period
              </span>
            </div>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          {loading ? (
            <div className="skeleton h-[214px] rounded-[20px]" />
          ) : (
            <EChart
              option={option}
              height={214}
              ariaLabel="Profit by day compared with the previous period"
            />
          )}
        </div>
      </div>

      <div className="px-5 pb-5">
        <div className="border-border rounded-[18px] border p-4">
          <div className="flex items-center justify-between">
            <p className="text-[15px] font-semibold">Customers</p>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="iconSm"
                  aria-label="Profit card options"
                >
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onSelect={() => navigate("/admin/analytics")}>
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

          <div className="mt-4 grid grid-cols-3 gap-3 sm:gap-5">
            {(customers ?? []).map((item) => {
              const style = SEGMENT_STYLE[item.segment];
              const Icon = style.icon;
              return (
                <div key={item.segment} className="relative min-w-0 pb-4 pl-3">
                  <span
                    aria-hidden
                    className={cn(
                      "absolute top-0 bottom-[5px] left-0 w-[2.5px] rounded-full",
                      style.text
                    )}
                    style={{ backgroundColor: "currentColor" }}
                  />
                  <div className="flex items-center gap-2">
                    <Icon className={cn("size-4 shrink-0", style.text)} />
                    <span className="tabular truncate text-[22px] leading-none font-semibold tracking-[-0.02em]">
                      {formatNumber(item.count)}
                    </span>
                  </div>
                  <p className="text-muted-foreground mt-2 truncate text-[12px]">
                    {CUSTOMER_SEGMENT_LABEL[item.segment]}s
                  </p>
                  <span
                    aria-hidden
                    className="absolute right-0 bottom-0 left-0 h-[6px] rounded-[4px]"
                    style={{ background: style.bar }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Card>
  );
}
