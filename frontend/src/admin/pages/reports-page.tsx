import { useMemo, useState } from "react";

import { formatCents } from "@opencart/shared";
import { toast } from "notch-toast";

import {
  ChartColumn,
  Download,
  Receipt,
  RotateCcw,
  TrendingUp,
} from "@/admin/components/common/icons";
import { CategoryRadialChart } from "@/admin/components/evilcharts/blocks/category-radial-echarts-chart";
import { RevenueProfitLineChart } from "@/admin/components/evilcharts/blocks/revenue-profit-line-echarts-chart";
import { Button } from "@/admin/components/ui/button";
import { Card } from "@/admin/components/ui/card";
import { StatCard } from "@/admin/components/ui/stat-card";
import { useSalesReport } from "@/admin/features/finances/api";
import { formatNumber } from "@/admin/utils/format";

const PRESETS = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "12m", label: "Last 12 months" },
];

const CHANNEL_LABEL: Record<string, string> = {
  online_store: "Online store",
  marketplace: "Marketplace",
  instagram: "Instagram",
  manual: "Manual",
};

export function ReportsPage() {
  const [preset, setPreset] = useState("30d");
  const { data, isLoading } = useSalesReport(preset);

  const profit = useMemo(
    () => (data?.series ?? []).reduce((sum, point) => sum + point.profit, 0),
    [data]
  );

  const exportCsv = () => {
    if (!data) return;
    const rows: (string | number)[][] = [
      ["Day", "Revenue (INR)", "Profit (INR)", "Orders"],
    ];
    for (const point of data.series)
      rows.push([
        point.day,
        (point.revenue / 100).toFixed(2),
        (point.profit / 100).toFixed(2),
        point.orders,
      ]);
    rows.push([]);
    rows.push(["Product", "SKU", "Units", "Revenue (INR)"]);
    for (const product of data.byProduct)
      rows.push([
        product.name,
        product.sku,
        product.units,
        (product.revenue / 100).toFixed(2),
      ]);
    rows.push([]);
    rows.push(["Category", "Units", "Revenue (INR)"]);
    for (const category of data.byCategory)
      rows.push([
        category.name,
        category.units,
        (category.revenue / 100).toFixed(2),
      ]);
    rows.push([]);
    rows.push(["Channel", "Orders", "Revenue (INR)"]);
    for (const channel of data.byChannel)
      rows.push([
        CHANNEL_LABEL[channel.name] ?? channel.name,
        channel.orders,
        (channel.revenue / 100).toFixed(2),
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
    link.download = `sales-report-${preset}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Report exported as CSV");
  };

  const revenueProfit = (data?.series ?? []).map((point) => ({
    day: point.day,
    revenue: point.revenue / 100,
    profit: point.profit / 100,
  }));

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">
            Reports
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={preset}
            onChange={(event) => setPreset(event.target.value)}
            className="border-border-strong bg-surface focus:border-primary/60 h-9 rounded-[9px] border pr-8 pl-2.5 text-[12.5px] focus:outline-none"
            aria-label="Report period"
          >
            {PRESETS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <Button
            variant="primary"
            size="sm"
            className="h-9 gap-1.5"
            onClick={exportCsv}
          >
            <Download className="size-4" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Revenue",
            value: data ? formatCents(data.totals.revenue) : undefined,
            icon: TrendingUp,
            tone: "primary" as const,
          },
          {
            label: "Gross profit",
            value: data ? formatCents(profit) : undefined,
            icon: ChartColumn,
            tone: "success" as const,
          },
          {
            label: "Tax collected",
            value: data ? formatCents(data.totals.tax) : undefined,
            icon: Receipt,
            tone: "violet" as const,
          },
          {
            label: "Refunds",
            value: data ? formatCents(data.refunds.amount) : undefined,
            hint: data ? `${data.refunds.count} refunds` : undefined,
            icon: RotateCcw,
            tone: "warning" as const,
          },
        ].map((tile) => (
          <StatCard
            key={tile.label}
            label={tile.label}
            value={tile.value ?? "—"}
            hint={tile.hint}
            icon={tile.icon}
            tone={tile.tone}
          />
        ))}
      </div>

      <Card className="p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold">Revenue and profit</h2>
          <span className="text-subtle-foreground text-[11.5px]">
            {data ? `${formatNumber(data.totals.orders)} paid orders` : "—"}
          </span>
        </div>
        <div className="mt-3 h-[280px]">
          <RevenueProfitLineChart points={revenueProfit} loading={isLoading} />
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between px-5 pt-5">
            <h2 className="text-[14px] font-semibold">Top products</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="flush-table card-table w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className="text-subtle-foreground px-4 pt-2 pb-2 text-[10.5px] font-semibold tracking-[0.06em] uppercase sm:px-5">
                    Product
                  </th>
                  <th className="text-subtle-foreground hidden px-5 pt-2 pb-2 text-[10.5px] font-semibold tracking-[0.06em] uppercase sm:table-cell">
                    Units
                  </th>
                  <th className="text-subtle-foreground px-4 pt-2 pb-2 text-[10.5px] font-semibold tracking-[0.06em] uppercase sm:px-5">
                    Revenue
                  </th>
                </tr>
              </thead>
              <tbody>
                {(data?.byProduct ?? []).map((product) => (
                  <tr key={product.id}>
                    <td className="px-4 py-2.5 sm:px-5">
                      <p className="truncate text-[12.5px] font-medium">
                        {product.name}
                      </p>
                      <p className="text-subtle-foreground tabular mt-0.5 text-[11px]">
                        {product.sku}
                      </p>
                    </td>
                    <td className="text-muted-foreground tabular hidden px-5 py-2.5 align-middle text-[12px] whitespace-nowrap sm:table-cell">
                      {formatNumber(product.units)}
                    </td>
                    <td className="tabular px-4 py-2.5 align-middle text-[12.5px] font-medium whitespace-nowrap sm:px-5">
                      {formatCents(product.revenue)}
                    </td>
                  </tr>
                ))}
                {!isLoading && (data?.byProduct ?? []).length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="text-muted-foreground px-4 py-6 text-center text-[12.5px] sm:px-5"
                    >
                      No sales in this window.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="flex flex-1 flex-col p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-semibold">By category</h2>
              <span className="text-subtle-foreground text-[11.5px]">
                Revenue share
              </span>
            </div>
            <div className="mt-2 h-[340px] flex-1 sm:h-[400px] xl:h-auto xl:min-h-[260px]">
              <CategoryRadialChart
                rows={data?.byCategory ?? []}
                loading={isLoading}
              />
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-1.5 text-[14px] font-semibold">
              <TrendingUp className="text-muted-foreground size-4" />
              By channel
            </h2>
            <div className="mt-3 space-y-1.5">
              {(data?.byChannel ?? []).map((channel) => (
                <div
                  key={channel.name}
                  className="flex items-center justify-between text-[12.5px]"
                >
                  <span className="text-muted-foreground">
                    {CHANNEL_LABEL[channel.name] ?? channel.name}
                  </span>
                  <span className="tabular">
                    <span className="text-subtle-foreground">
                      {formatNumber(channel.orders)} orders ·{" "}
                    </span>
                    <span className="font-medium">
                      {formatCents(channel.revenue)}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
