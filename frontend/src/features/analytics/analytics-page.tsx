import { formatCents } from "@opencart/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChartColumn, Globe, Users, Zap } from "@/components/icons";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { formatDayMonth, formatNumber } from "@/lib/format";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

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

function delta(current: number, previous: number) {
  if (previous === 0) return current === 0 ? 0 : 100;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

export function AnalyticsPage() {
  const [preset, setPreset] = useState("30d");
  const traffic = useQuery({ queryKey: ["analytics", "traffic", preset], queryFn: () => api.get<Traffic>("/api/analytics/traffic", { preset }) });
  const funnel = useQuery({ queryKey: ["analytics", "funnel", preset], queryFn: () => api.get<Funnel>("/api/analytics/funnel", { preset }) });
  const cohorts = useQuery({ queryKey: ["analytics", "cohorts"], queryFn: () => api.get<Cohorts>("/api/analytics/cohorts") });

  const data = traffic.data;
  const chart = (data?.series ?? []).map((row) => ({ label: formatDayMonth(row.day), visitors: row.visitors, pageViews: row.pageViews }));
  const stageMax = Math.max(...(funnel.data?.stages ?? []).map((stage) => stage.count), 1);

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Analytics</h1>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">Traffic, the order funnel and repeat purchase by cohort.</p>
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
        <div className="mt-4 h-[240px]">
          {traffic.isLoading ? (
            <div className="skeleton h-full rounded-xl" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chart} margin={{ top: 6, right: 6, left: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id="visitorsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--grid-line)" strokeDasharray="3 4" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 10.5, fill: "var(--subtle-foreground)" }} tickMargin={8} minTickGap={34} />
                <YAxis tickLine={false} axisLine={false} width={44} tick={{ fontSize: 10.5, fill: "var(--subtle-foreground)" }} tickFormatter={(value: number) => `${Math.round(value / 1000)}k`} />
                <Tooltip
                  cursor={{ stroke: "var(--border-strong)", strokeDasharray: "4 4" }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const visitors = payload.find((item) => item.dataKey === "visitors")?.value as number | undefined;
                    const pageViews = payload.find((item) => item.dataKey === "pageViews")?.value as number | undefined;
                    return (
                      <div className="rounded-[10px] border border-border bg-surface px-3 py-2 shadow-pop">
                        <p className="text-[11px] text-muted-foreground">{label}</p>
                        <p className="text-[12.5px] font-semibold tabular">{formatNumber(visitors ?? 0)} visitors</p>
                        <p className="text-[11.5px] text-muted-foreground tabular">{formatNumber(pageViews ?? 0)} page views</p>
                      </div>
                    );
                  }}
                />
                <Area type="monotone" dataKey="visitors" stroke="var(--primary)" strokeWidth={2} fill="url(#visitorsFill)" dot={false} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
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
          <h2 className="text-[14px] font-semibold">Channels</h2>
          <div className="mt-3 space-y-2.5">
            {(data?.channels ?? []).map((channel) => {
              const max = Math.max(...(data?.channels ?? []).map((row) => row.revenue), 1);
              return (
                <div key={channel.name}>
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="capitalize text-muted-foreground">{channel.name.replace(/_/g, " ")}</span>
                    <span className="font-medium tabular">{formatCents(channel.revenue)}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-surface-muted">
                    <div className="h-full rounded-full bg-violet" style={{ width: `${Math.round((channel.revenue / max) * 100)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4">
          <h2 className="text-[14px] font-semibold">Cohorts by first purchase</h2>
          <span className="text-[11.5px] text-subtle-foreground">Repeat rate within each monthly cohort</span>
        </div>
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-y border-border bg-surface-muted/40">
              {["Cohort", "Customers", "Repeat buyers", "Repeat rate", "Revenue"].map((label) => (
                <th key={label} className={`px-5 py-2 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-subtle-foreground ${["Revenue", "Customers", "Repeat buyers"].includes(label) ? "text-right" : ""}`}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(cohorts.data?.items ?? []).map((row) => (
              <tr key={row.cohort} className="border-b border-border last:border-0">
                <td className="px-5 py-2.5 text-[12.5px] font-medium tabular">{row.cohort}</td>
                <td className="px-5 py-2.5 text-right text-[12.5px] text-muted-foreground tabular">{formatNumber(row.customers)}</td>
                <td className="px-5 py-2.5 text-right text-[12.5px] text-muted-foreground tabular">{formatNumber(row.repeatCustomers)}</td>
                <td className="px-5 py-2.5">
                  <div className="flex items-center justify-end gap-2">
                    <div className="h-1.5 w-16 rounded-full bg-surface-muted">
                      <div className="h-full rounded-full bg-success" style={{ width: `${row.repeatRatePct}%` }} />
                    </div>
                    <span className="w-9 text-right text-[12px] font-medium tabular">{row.repeatRatePct}%</span>
                  </div>
                </td>
                <td className="px-5 py-2.5 text-right text-[12.5px] font-medium tabular">{formatCents(row.revenueCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
