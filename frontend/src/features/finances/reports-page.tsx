import { formatCents } from "@opencart/shared";
import { useMemo, useState } from "react";
import { Download, TrendingUp } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDayMonth, formatNumber } from "@/lib/format";
import { toast } from "notch-toast";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useSalesReport } from "./api";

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

  const profit = useMemo(() => (data?.series ?? []).reduce((sum, point) => sum + point.profit, 0), [data]);

  const exportCsv = () => {
    if (!data) return;
    const rows: (string | number)[][] = [["Day", "Revenue (USD)", "Profit (USD)", "Orders"]];
    for (const point of data.series) rows.push([point.day, (point.revenue / 100).toFixed(2), (point.profit / 100).toFixed(2), point.orders]);
    rows.push([]);
    rows.push(["Product", "SKU", "Units", "Revenue (USD)"]);
    for (const product of data.byProduct) rows.push([product.name, product.sku, product.units, (product.revenue / 100).toFixed(2)]);
    rows.push([]);
    rows.push(["Category", "Units", "Revenue (USD)"]);
    for (const category of data.byCategory) rows.push([category.name, category.units, (category.revenue / 100).toFixed(2)]);
    rows.push([]);
    rows.push(["Channel", "Orders", "Revenue (USD)"]);
    for (const channel of data.byChannel) rows.push([CHANNEL_LABEL[channel.name] ?? channel.name, channel.orders, (channel.revenue / 100).toFixed(2)]);

    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `sales-report-${preset}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Report exported as CSV");
  };

  const chartData = (data?.series ?? []).map((point) => ({
    label: formatDayMonth(point.day),
    revenue: point.revenue / 100,
    profit: point.profit / 100,
  }));

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Reports</h1>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">Sales, profit and tax by period, product, category and channel.</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={preset}
            onChange={(event) => setPreset(event.target.value)}
            className="h-9 rounded-[9px] border border-border-strong bg-surface px-2.5 text-[12.5px] focus:border-primary/60 focus:outline-none"
            aria-label="Report period"
          >
            {PRESETS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <Button variant="primary" size="sm" className="h-9 gap-1.5" onClick={exportCsv}>
            <Download className="size-4" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Revenue", value: data ? formatCents(data.totals.revenue) : undefined },
          { label: "Gross profit", value: data ? formatCents(profit) : undefined },
          { label: "Tax collected", value: data ? formatCents(data.totals.tax) : undefined },
          { label: "Refunds", value: data ? `${formatCents(data.refunds.amount)} · ${data.refunds.count}` : undefined },
        ].map((tile) => (
          <Card key={tile.label} className="p-4">
            <p className="text-[11.5px] font-medium text-muted-foreground">{tile.label}</p>
            {tile.value === undefined ? <Skeleton className="mt-2 h-6 w-24" /> : <p className="mt-1.5 text-[19px] font-semibold tracking-[-0.02em] tabular">{tile.value}</p>}
          </Card>
        ))}
      </div>

      <Card className="p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold">Revenue and profit</h2>
          <span className="text-[11.5px] text-subtle-foreground">
            {data ? `${formatNumber(data.totals.orders)} paid orders` : "—"}
          </span>
        </div>
        <div className="mt-4 h-[240px]">
          {isLoading ? (
            <div className="skeleton h-full rounded-xl" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 6, right: 6, left: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="profitFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--success)" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="var(--success)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--grid-line)" strokeDasharray="3 4" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 10.5, fill: "var(--subtle-foreground)" }} tickMargin={8} minTickGap={34} />
                <YAxis tickLine={false} axisLine={false} width={48} tick={{ fontSize: 10.5, fill: "var(--subtle-foreground)" }} tickFormatter={(value: number) => `$${Math.round(value / 1000)}k`} />
                <Tooltip
                  cursor={{ stroke: "var(--border-strong)", strokeDasharray: "4 4" }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const revenue = payload.find((item) => item.dataKey === "revenue")?.value as number | undefined;
                    const margin = payload.find((item) => item.dataKey === "profit")?.value as number | undefined;
                    return (
                      <div className="rounded-[10px] border border-border bg-surface px-3 py-2 shadow-pop">
                        <p className="text-[11px] text-muted-foreground">{label}</p>
                        <p className="text-[12.5px] font-semibold tabular">{formatCents(Math.round((revenue ?? 0) * 100))}</p>
                        <p className="text-[11.5px] text-success tabular">{formatCents(Math.round((margin ?? 0) * 100))} profit</p>
                      </div>
                    );
                  }}
                />
                <Area type="monotone" dataKey="revenue" stroke="var(--primary)" strokeWidth={2} fill="url(#revenueFill)" dot={false} isAnimationActive={false} />
                <Area type="monotone" dataKey="profit" stroke="var(--success)" strokeWidth={1.8} fill="url(#profitFill)" dot={false} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-[14px] font-semibold">Top products</h2>
          <table className="mt-3 w-full border-collapse text-left">
            <tbody>
              {(data?.byProduct ?? []).map((product) => (
                <tr key={product.id} className="border-b border-border last:border-0">
                  <td className="py-2">
                    <p className="text-[12.5px] font-medium">{product.name}</p>
                    <p className="text-[11px] text-subtle-foreground tabular">{product.sku}</p>
                  </td>
                  <td className="py-2 text-right text-[12px] text-muted-foreground tabular">{formatNumber(product.units)} units</td>
                  <td className="py-2 text-right text-[12.5px] font-medium tabular">{formatCents(product.revenue)}</td>
                </tr>
              ))}
              {!isLoading && (data?.byProduct ?? []).length === 0 ? <p className="py-4 text-[12.5px] text-muted-foreground">No sales in this window.</p> : null}
            </tbody>
          </table>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="p-5">
            <h2 className="text-[14px] font-semibold">By category</h2>
            <div className="mt-3 space-y-2.5">
              {(data?.byCategory ?? []).map((category) => {
                const max = Math.max(...(data?.byCategory ?? []).map((row) => row.revenue), 1);
                return (
                  <div key={category.name}>
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="text-muted-foreground">{category.name}</span>
                      <span className="font-medium tabular">{formatCents(category.revenue)}</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-surface-muted">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round((category.revenue / max) * 100)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-1.5 text-[14px] font-semibold">
              <TrendingUp className="size-4 text-muted-foreground" />
              By channel
            </h2>
            <div className="mt-3 space-y-1.5">
              {(data?.byChannel ?? []).map((channel) => (
                <div key={channel.name} className="flex items-center justify-between text-[12.5px]">
                  <span className="text-muted-foreground">{CHANNEL_LABEL[channel.name] ?? channel.name}</span>
                  <span className="tabular">
                    <span className="text-subtle-foreground">{formatNumber(channel.orders)} orders · </span>
                    <span className="font-medium">{formatCents(channel.revenue)}</span>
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
