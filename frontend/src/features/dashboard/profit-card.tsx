import type { CustomerMix, ProfitSummary } from "@opencart/shared";
import { formatCents, formatCompactCents, CUSTOMER_SEGMENT_LABEL } from "@opencart/shared";
import { MoreHorizontal, ShoppingBag, Store, Users } from "@/components/icons";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatDayMonth, formatNumber } from "@/lib/format";
import { useMemo } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DeltaBadge } from "./kpi-card";

const SEGMENT_STYLE = {
  retailer: { icon: ShoppingBag, color: "bg-primary", text: "text-primary", soft: "bg-primary-soft" },
  distributor: { icon: Users, color: "bg-success", text: "text-success", soft: "bg-success-soft" },
  wholesaler: { icon: Store, color: "bg-warning", text: "text-warning", soft: "bg-warning-soft" },
} as const;

type ChartPoint = { month: string; value: number; previous: number; date: string };

function ProfitTooltip({ active, payload, label }: { active?: boolean; payload?: { payload: ChartPoint }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;
  if (!point) return null;
  return (
    <div className="rounded-[10px] border border-border bg-surface/95 px-3 py-2 shadow-pop backdrop-blur">
      <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">{formatDayMonth(point.date)}</p>
      <div className="flex items-center gap-4">
        <div>
          <p className="text-[10.5px] text-subtle-foreground">This period</p>
          <p className="text-[13px] font-semibold tabular">{formatCents(point.value)}</p>
        </div>
        <div>
          <p className="text-[10.5px] text-subtle-foreground">Previous</p>
          <p className="text-[13px] font-medium text-muted-foreground tabular">{formatCents(point.previous)}</p>
        </div>
      </div>
      <p className="mt-1 text-[10.5px] text-subtle-foreground">{label}</p>
    </div>
  );
}

export function ProfitCard({ profit, customers, loading }: { profit?: ProfitSummary; customers?: CustomerMix[]; loading?: boolean }) {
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

  const totalCustomers = (customers ?? []).reduce((sum, item) => sum + item.count, 0);

  return (
    <Card className="animate-rise overflow-hidden">
      <div className="px-5 pt-5">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold tracking-[-0.01em]">Total Profit</h3>
          <Button variant="ghost" size="iconSm" aria-label="Profit options">
            <MoreHorizontal />
          </Button>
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

      <div className="mt-5 h-[196px] w-full pr-4">
        {loading ? (
          <div className="skeleton mx-5 h-[180px] rounded-xl" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 6, right: 6, left: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="profitFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.18} />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--grid-line)" strokeDasharray="3 4" />
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 10.5, fill: "var(--subtle-foreground)" }}
                tickMargin={10}
                minTickGap={34}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={44}
                tick={{ fontSize: 10.5, fill: "var(--subtle-foreground)" }}
                tickFormatter={(value: number) => `$${Math.round(value / 1000)}k`}
              />
              <Tooltip content={<ProfitTooltip />} cursor={{ stroke: "var(--border-strong)", strokeDasharray: "4 4" }} />
              <Line
                type="monotone"
                dataKey="previous"
                stroke="var(--border-strong)"
                strokeWidth={1.6}
                strokeDasharray="5 4"
                dot={false}
                activeDot={false}
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="var(--primary)"
                strokeWidth={2.2}
                fill="url(#profitFill)"
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2.5, stroke: "var(--surface)", fill: "var(--primary)" }}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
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
