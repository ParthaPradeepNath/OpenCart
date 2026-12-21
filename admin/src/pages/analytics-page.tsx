import { useMemo, useState } from "react";

import { formatCents } from "@opencart/shared";
import { useQuery } from "@tanstack/react-query";

import { tooltipCard, useChartPalette } from "@/components/charts";
import { ChartColumn, Globe, Users, Zap } from "@/components/common/icons";
import {
  CHANNEL_PALETTES,
  ChannelPieChart,
} from "@/components/evilcharts/blocks/channel-pie-echarts-chart";
import { DailyVisitorsBarChart } from "@/components/evilcharts/blocks/daily-visitors-echarts-bar-chart";
import { FunnelRadialChart } from "@/components/evilcharts/blocks/funnel-radial-echarts-chart";
import { TrafficLineChart } from "@/components/evilcharts/blocks/traffic-line-echarts-chart";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/services/api-client";
import { formatNumber } from "@/utils/format";

type Traffic = {
  window: { from: string; to: string; days: number };
  series: {
    day: string;
    pageViews: number;
    visitors: number;
    clicks: number;
    orders: number;
  }[];
  totals: {
    pageViews: number;
    visitors: number;
    clicks: number;
    orders: number;
  };
  previous: {
    pageViews: number;
    visitors: number;
    clicks: number;
    orders: number;
  };
  channels: { name: string; revenue: number; orders: number }[];
};

type Funnel = {
  stages: { key: string; label: string; count: number; source: string }[];
};

type Cohorts = {
  items: {
    cohort: string;
    customers: number;
    repeatCustomers: number;
    repeatRatePct: number;
    revenueCents: number;
    orders: number;
  }[];
};

const PRESETS = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "12m", label: "12 months" },
];

function channelLabel(name: string) {
  return name
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function delta(current: number, previous: number) {
  if (previous === 0) return current === 0 ? 0 : 100;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

export function AnalyticsPage() {
  const [preset, setPreset] = useState("30d");
  const palette = useChartPalette();
  const traffic = useQuery({
    queryKey: ["analytics", "traffic", preset],
    queryFn: () => api.get<Traffic>("/api/analytics/traffic", { preset }),
  });
  const funnel = useQuery({
    queryKey: ["analytics", "funnel", preset],
    queryFn: () => api.get<Funnel>("/api/analytics/funnel", { preset }),
  });
  const cohorts = useQuery({
    queryKey: ["analytics", "cohorts"],
    queryFn: () => api.get<Cohorts>("/api/analytics/cohorts"),
  });

  const data = traffic.data;

  const revenueMix = useMemo(() => {
    const channels = (data?.channels ?? []).filter(
      (channel) => channel.revenue > 0
    );
    const total = channels.reduce((sum, channel) => sum + channel.revenue, 0);
    const rows = channels.map((channel, index) => ({
      channel: `ch-${index}`,
      label: channelLabel(channel.name),
      revenue: Number((channel.revenue / 100).toFixed(2)),
      revenueCents: channel.revenue,
      orders: channel.orders,
      colors: CHANNEL_PALETTES[index % CHANNEL_PALETTES.length]!,
    }));
    return { rows };
  }, [data]);

  const revenueMixTooltip = useMemo(
    () => ({
      show: true,
      trigger: "item",
      confine: true,
      backgroundColor: "transparent",
      borderWidth: 0,
      padding: 0,
      extraCssText: "box-shadow:none;",
      formatter: (params: unknown) => {
        const point = (Array.isArray(params) ? params[0] : params) as {
          name?: string;
        } | null;
        const row = revenueMix.rows.find(
          (item) => item.channel === point?.name
        );
        if (!row) return "";
        return tooltipCard(palette, row.label, [
          {
            label: "Revenue",
            value: formatCents(row.revenueCents),
            color: palette.isDark ? row.colors.dark[0] : row.colors.light[0],
          },
          { label: "Orders", value: formatNumber(row.orders) },
        ]);
      },
    }),
    [palette, revenueMix]
  );

  const dailyVisitors = useMemo(
    () =>
      (data?.series ?? []).map((row) => ({
        day: row.day,
        pageViews: row.pageViews,
        visitors: row.visitors,
      })),
    [data]
  );

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">
            Analytics
          </h1>
        </div>
        <div className="border-border bg-surface flex items-center rounded-[9px] border p-0.5">
          {PRESETS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setPreset(option.value)}
              className={`h-8 rounded-[7px] px-3 text-[12px] font-medium transition-colors ${
                preset === option.value
                  ? "bg-primary-soft text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            key: "pageViews" as const,
            label: "Page views",
            icon: Globe,
            tint: "from-primary-soft/80",
            chip: "bg-primary-soft text-primary",
          },
          {
            key: "visitors" as const,
            label: "Visitors",
            icon: Users,
            tint: "from-violet-soft/80",
            chip: "bg-violet-soft text-violet",
          },
          {
            key: "clicks" as const,
            label: "Clicks",
            icon: Zap,
            tint: "from-warning-soft/80",
            chip: "bg-warning-soft text-warning",
          },
          {
            key: "orders" as const,
            label: "Orders",
            icon: ChartColumn,
            tint: "from-success-soft/80",
            chip: "bg-success-soft text-success",
          },
        ].map((kpi) => {
          const value = data?.totals[kpi.key];
          const change = data
            ? delta(data.totals[kpi.key], data.previous[kpi.key])
            : 0;
          const Icon = kpi.icon;
          return (
            <Card
              key={kpi.key}
              className={`relative overflow-hidden bg-gradient-to-br ${kpi.tint} via-surface to-surface via-40% p-4`}
            >
              <div className="flex items-center justify-between">
                <p className="text-muted-foreground text-[11.5px] font-medium">
                  {kpi.label}
                </p>
                <span
                  className={`grid size-8 shrink-0 place-items-center rounded-[10px] ${kpi.chip}`}
                >
                  <Icon className="size-4" />
                </span>
              </div>
              {value === undefined ? (
                <Skeleton className="mt-2 h-6 w-24" />
              ) : (
                <div className="mt-1.5 flex items-center gap-2">
                  <p className="tabular text-[19px] font-semibold tracking-[-0.02em]">
                    {formatNumber(value)}
                  </p>
                  <span
                    className={`tabular inline-flex items-center rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold ${
                      change >= 0
                        ? "bg-success-soft text-success"
                        : "bg-danger-soft text-danger"
                    }`}
                  >
                    {change >= 0 ? "+" : ""}
                    {change}%
                  </span>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <Card className="flex flex-col p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold">Traffic</h2>
          <span className="text-subtle-foreground text-[11.5px]">
            Visitors and page views per day
          </span>
        </div>
        <div className="mt-3 h-[280px]">
          <TrafficLineChart
            points={dailyVisitors}
            loading={traffic.isLoading}
          />
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="flex flex-col p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold">Order funnel</h2>
            <span className="text-subtle-foreground text-[11.5px]">
              Sessions per stage · log scale
            </span>
          </div>
          <div className="mt-2 h-[340px] flex-1 sm:h-[400px] xl:h-auto xl:min-h-[300px]">
            <FunnelRadialChart
              stages={funnel.data?.stages ?? []}
              loading={funnel.isLoading}
            />
          </div>
        </Card>

        <Card className="flex flex-col p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold">Channels</h2>
            <span className="text-subtle-foreground text-[11.5px]">
              Revenue share
            </span>
          </div>
          <div className="mt-2 flex-1">
            {!traffic.isLoading && revenueMix.rows.length === 0 ? (
              <p className="text-subtle-foreground flex h-full items-center justify-center text-[12px]">
                No channel revenue in this window.
              </p>
            ) : (
              <ChannelPieChart
                rows={revenueMix.rows}
                loading={traffic.isLoading}
                chartOptions={{ tooltip: revenueMixTooltip }}
              />
            )}
          </div>
        </Card>
      </div>

      <Card className="flex flex-col p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[14px] font-semibold">Daily activity</h2>
        </div>
        <div className="mt-3 h-[240px]">
          <DailyVisitorsBarChart
            points={dailyVisitors}
            loading={traffic.isLoading}
          />
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-5">
          <h2 className="text-[14px] font-semibold">
            Cohorts by first purchase
          </h2>
          <span className="text-subtle-foreground text-[11.5px]">
            Repeat rate within each monthly cohort
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="flush-table card-table w-full border-collapse text-left">
            <thead>
              <tr>
                {[
                  "Cohort",
                  "Customers",
                  "Repeat buyers",
                  "Repeat rate",
                  "Revenue",
                ].map((label) => (
                  <th
                    key={label}
                    className="text-subtle-foreground px-5 py-2.5 text-[10.5px] font-semibold tracking-[0.06em] uppercase"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(cohorts.data?.items ?? []).map((row) => (
                <tr key={row.cohort}>
                  <td className="tabular px-5 py-3 text-[12.5px] font-medium">
                    {row.cohort}
                  </td>
                  <td className="text-muted-foreground tabular px-5 py-3 text-[12.5px]">
                    {formatNumber(row.customers)}
                  </td>
                  <td className="text-muted-foreground tabular px-5 py-3 text-[12.5px]">
                    {formatNumber(row.repeatCustomers)}
                  </td>
                  <td className="px-5 py-3">
                    <div>
                      <Badge
                        tone={
                          row.repeatRatePct >= 60
                            ? "success"
                            : row.repeatRatePct >= 30
                              ? "warning"
                              : "danger"
                        }
                      >
                        {row.repeatRatePct}%
                      </Badge>
                    </div>
                  </td>
                  <td className="tabular px-5 py-3 text-[12.5px] font-medium">
                    {formatCents(row.revenueCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
