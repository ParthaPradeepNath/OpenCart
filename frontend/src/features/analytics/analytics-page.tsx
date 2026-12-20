import { CURRENCY, formatCents } from "@opencart/shared";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { EChartsPieChart, type ChartConfig } from "@/components/evilcharts/charts/echarts-pie-chart";
import { ChartColumn, Globe, Users, Zap } from "@/components/icons";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { formatDayMonth, formatNumber } from "@/lib/format";
import { areaChartOption, calendarOption, EChart, tooltipCard, useChartPalette } from "@/components/charts";

type Traffic = {
  window: { from: string; to: string; days: number };
  series: { day: string; pageViews: number; visitors: number; clicks: number; orders: number }[];
  totals: { pageViews: number; visitors: number; clicks: number; orders: number };
  previous: { pageViews: number; visitors: number; clicks: number; orders: number };
  channels: { name: string; revenue: number; orders: number }[];
};

type Funnel = { stages: { key: string; label: string; count: number; source: string }[] };

type Cohorts = { items: { cohort: string; customers: number; repeatCustomers: number; repeatRatePct: number; revenueCents: number; orders: number }[] };

const PRESETS = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "12m", label: "12 months" },
];

const CHANNEL_COLORS: { light: string[]; dark: string[] }[] = [
  { light: ["#7c5cfc"], dark: ["#a78bfa"] },
  { light: ["#2c6bfa"], dark: ["#79a2ff"] },
  { light: ["#0284c7"], dark: ["#38bdf8"] },
  { light: ["#0f9d58"], dark: ["#34d399"] },
  { light: ["#e08a2e"], dark: ["#f2b568"] },
  { light: ["#e5484d"], dark: ["#f47c80"] },
];

function channelLabel(name: string) {
  return name.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function delta(current: number, previous: number) {
  if (previous === 0) return current === 0 ? 0 : 100;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

export function AnalyticsPage() {
  const [preset, setPreset] = useState("30d");
  const palette = useChartPalette();
  const traffic = useQuery({ queryKey: ["analytics", "traffic", preset], queryFn: () => api.get<Traffic>("/api/analytics/traffic", { preset }) });
  const funnel = useQuery({ queryKey: ["analytics", "funnel", preset], queryFn: () => api.get<Funnel>("/api/analytics/funnel", { preset }) });
  const cohorts = useQuery({ queryKey: ["analytics", "cohorts"], queryFn: () => api.get<Cohorts>("/api/analytics/cohorts") });

  const data = traffic.data;
  const chart = (data?.series ?? []).map((row) => ({ label: formatDayMonth(row.day), visitors: row.visitors, pageViews: row.pageViews }));
  const stageMax = Math.max(...(funnel.data?.stages ?? []).map((stage) => stage.count), 1);

  const trafficOption = useMemo(
    () =>
      areaChartOption(palette, {
        categories: chart.map((point) => point.label),
        series: [{ key: "visitors", label: "Visitors", values: chart.map((point) => point.visitors), color: palette.primary, fill: true }],
        yFormatter: (value) => `${Math.round(value / 1000)}k`,
        tooltip: (index) => {
          const point = chart[index];
          if (!point) return "";
          return tooltipCard(palette, point.label, [
            { label: "Visitors", value: formatNumber(point.visitors), color: palette.primary },
            { label: "Page views", value: formatNumber(point.pageViews) },
          ]);
        },
      }),
    [palette, chart],
  );

  const revenueMix = useMemo(() => {
    const channels = (data?.channels ?? []).filter((channel) => channel.revenue > 0);
    const total = channels.reduce((sum, channel) => sum + channel.revenue, 0);
    const rows = channels.map((channel, index) => ({
      channel: `ch-${index}`,
      label: channelLabel(channel.name),
      revenue: Number((channel.revenue / 100).toFixed(2)),
      revenueCents: channel.revenue,
      orders: channel.orders,
      colors: CHANNEL_COLORS[index % CHANNEL_COLORS.length]!,
    }));
    const config = Object.fromEntries(rows.map((row) => [row.channel, { label: row.label, colors: row.colors }])) as ChartConfig;
    const totalLabel = new Intl.NumberFormat("en-US", { style: "currency", currency: CURRENCY, notation: "compact", maximumFractionDigits: 1 }).format(total / 100);
    return { rows, config, totalLabel };
  }, [data]);

  const calendar = useMemo(() => {
    const series = data?.series ?? [];
    if (series.length === 0) return { option: null, max: 0 };
    const values = series.map((row) => ({ date: row.day, value: row.visitors }));
    const max = Math.max(...values.map((row) => row.value), 1);
    return {
      option: calendarOption(palette, { from: series[0]!.day, to: series[series.length - 1]!.day, data: values, max }),
      max,
    };
  }, [palette, data]);

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Analytics</h1>
        </div>
        <div className="flex items-center rounded-[9px] border border-border bg-surface p-0.5">
          {PRESETS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setPreset(option.value)}
              className={`h-8 rounded-[7px] px-3 text-[12px] font-medium transition-colors ${
                preset === option.value ? "bg-primary-soft text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { key: "pageViews" as const, label: "Page views", icon: Globe },
          { key: "visitors" as const, label: "Visitors", icon: Users },
          { key: "clicks" as const, label: "Clicks", icon: Zap },
          { key: "orders" as const, label: "Orders", icon: ChartColumn },
        ].map((kpi) => {
          const value = data?.totals[kpi.key];
          const change = data ? delta(data.totals[kpi.key], data.previous[kpi.key]) : 0;
          const Icon = kpi.icon;
          return (
            <Card key={kpi.key} className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-[11.5px] font-medium text-muted-foreground">{kpi.label}</p>
                <Icon className="size-4 text-subtle-foreground" />
              </div>
              {value === undefined ? (
                <Skeleton className="mt-2 h-6 w-24" />
              ) : (
                <div className="mt-1.5 flex items-baseline gap-2">
                  <p className="text-[19px] font-semibold tracking-[-0.02em] tabular">{formatNumber(value)}</p>
                  <span className={`text-[11px] font-semibold ${change >= 0 ? "text-success" : "text-danger"}`}>
                    {change >= 0 ? "+" : ""}
                    {change}%
                  </span>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <Card className="p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold">Traffic</h2>
          <span className="text-[11.5px] text-subtle-foreground">Visitors and page views per day</span>
        </div>
        <div className="mt-4">
          {traffic.isLoading ? (
            <div className="skeleton h-[240px] rounded-xl" />
          ) : (
            <EChart option={trafficOption} height={240} ariaLabel="Visitors per day" />
          )}
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="p-5">
          <h2 className="text-[14px] font-semibold">Order funnel</h2>
          <p className="mt-0.5 text-[11.5px] text-subtle-foreground">Visits and clicks come from analytics; the rest from orders.</p>
          <div className="mt-4 space-y-3">
            {(funnel.data?.stages ?? []).map((stage) => (
              <div key={stage.key}>
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="text-muted-foreground">{stage.label}</span>
                  <span className="font-medium tabular">{formatNumber(stage.count)}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-surface-muted">
                  <div className="h-full rounded-full bg-primary/80" style={{ width: `${Math.max(2, Math.round((stage.count / stageMax) * 100))}%` }} />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-subtle-foreground">
            Cart and checkout-start events need the storefront; until then those steps count order starts.
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold">Channels</h2>
            <span className="text-[11.5px] text-subtle-foreground">Revenue share</span>
          </div>
          {traffic.isLoading ? (
            <div className="mt-3 skeleton h-[188px] rounded-xl" />
          ) : revenueMix.rows.length === 0 ? (
            <p className="mt-6 text-center text-[12px] text-subtle-foreground">No channel revenue in this window.</p>
          ) : (
            <div className="mt-3 flex items-center gap-3 sm:gap-4">
              <div className="relative aspect-square w-[40%] max-w-[172px] shrink-0">
                <EChartsPieChart
                  data={revenueMix.rows}
                  config={revenueMix.config}
                  dataKey="revenue"
                  nameKey="channel"
                  className="h-full w-full"
                >
                  <EChartsPieChart.Tooltip roundness="lg" />
                  <EChartsPieChart.Pie innerRadius="66%" outerRadius="94%" paddingAngle={5} cornerRadius={10} startAngle={90} endAngle={-270} />
                </EChartsPieChart>
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="flex aspect-square w-[58%] flex-col items-center justify-center rounded-full border border-dashed border-border-strong text-center">
                    <span className="text-[14px] font-semibold leading-none tracking-[-0.02em] tabular text-foreground">{revenueMix.totalLabel}</span>
                    <span className="mt-1 text-[10px] text-subtle-foreground">Total revenue</span>
                  </div>
                </div>
              </div>
              <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5">
                {revenueMix.rows.map((row) => (
                  <div key={row.channel} className="flex items-center gap-2">
                    <span
                      className="size-2.5 shrink-0 rounded-[3px]"
                      style={{ backgroundColor: palette.isDark ? row.colors.dark[0] : row.colors.light[0] }}
                    />
                    <span className="truncate text-[11.5px] text-muted-foreground">{row.label}</span>
                    <span className="ml-auto shrink-0 text-[11.5px] font-medium tabular">{formatCents(row.revenueCents)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold">Daily activity</h2>
            <span className="text-[11.5px] text-subtle-foreground">Visitors</span>
          </div>
          <div className="mt-2">
            {!calendar.option ? (
              <div className="skeleton h-[178px] rounded-xl" />
            ) : (
              <EChart option={calendar.option} height={178} ariaLabel="Calendar heatmap of visitors per day" />
            )}
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between px-5 pt-5 pb-2">
          <h2 className="text-[14px] font-semibold">Cohorts by first purchase</h2>
          <span className="text-[11.5px] text-subtle-foreground">Repeat rate within each monthly cohort</span>
        </div>
        <div className="pb-2">
          <table className="flush-table flat w-full border-collapse text-left">
            <thead>
              <tr>
                {["Cohort", "Customers", "Repeat buyers", "Repeat rate", "Revenue"].map((label) => (
                  <th
                    key={label}
                    className={`px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-subtle-foreground ${["Customers", "Repeat buyers", "Repeat rate", "Revenue"].includes(label) ? "text-right" : ""}`}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(cohorts.data?.items ?? []).map((row) => (
                <tr key={row.cohort} className="">
                  <td className="px-5 py-3 text-[12.5px] font-medium tabular">{row.cohort}</td>
                  <td className="px-5 py-3 text-right text-[12.5px] text-muted-foreground tabular">{formatNumber(row.customers)}</td>
                  <td className="px-5 py-3 text-right text-[12.5px] text-muted-foreground tabular">{formatNumber(row.repeatCustomers)}</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-2.5">
                      <div className="h-1.5 w-16 rounded-full bg-surface-muted">
                        <div className="h-full rounded-full bg-success" style={{ width: `${row.repeatRatePct}%` }} />
                      </div>
                      <span className="w-9 text-right text-[12px] font-medium tabular">{row.repeatRatePct}%</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-right text-[12.5px] font-medium tabular">{formatCents(row.revenueCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
