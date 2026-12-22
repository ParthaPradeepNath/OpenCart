"use client";

import { formatCents, formatCompactMoney } from "@opencart/shared";

import { tooltipCard, useChartPalette } from "@/admin/components/charts";
import {
  type ChartConfig,
  EChartsLineChart,
} from "@/admin/components/evilcharts/charts/echarts-line-chart";
import { formatDayMonth } from "@/admin/utils/format";

export type RevenueProfitPoint = {
  day: string;
  revenue: number;
  profit: number;
};

export function RevenueProfitLineChart({
  points,
  loading,
}: {
  points: RevenueProfitPoint[];
  loading?: boolean;
}) {
  const palette = useChartPalette();

  const config = {
    revenue: {
      label: "Revenue",
      colors: {
        light: ["#6366f1", "#3b82f6", "#06b6d4"],
        dark: ["#818cf8", "#60a5fa", "#22d3ee"],
      },
    },
    profit: {
      label: "Profit",
      colors: {
        light: ["#10b981", "#34d399"],
        dark: ["#34d399", "#6ee7b7"],
      },
    },
  } satisfies ChartConfig;

  const rows = points.map((point) => ({
    day: formatDayMonth(point.day),
    revenue: point.revenue,
    profit: point.profit,
  }));

  const stride = Math.max(1, Math.ceil(rows.length / 8));

  const tooltip = {
    show: true,
    trigger: "axis",
    confine: true,
    backgroundColor: "transparent",
    borderWidth: 0,
    padding: 0,
    extraCssText: "box-shadow:none;",
    formatter: (params: unknown) => {
      const list = Array.isArray(params) ? params : [params];
      const first = list[0] as { dataIndex?: number } | undefined;
      const point = points[first?.dataIndex ?? -1];
      if (!point) return "";
      return tooltipCard(palette, formatDayMonth(point.day), [
        {
          label: "Revenue",
          value: formatCents(Math.round(point.revenue * 100)),
          color: palette.primary,
        },
        {
          label: "Profit",
          value: formatCents(Math.round(point.profit * 100)),
          color: palette.success,
        },
      ]);
    },
  };

  return (
    <div
      className="h-full min-h-[220px] w-full"
      role="img"
      aria-label="Revenue and profit per day"
    >
      <EChartsLineChart
        data={loading ? [] : rows}
        config={config}
        xDataKey="day"
        className="h-full w-full"
        curveType="bump"
        isLoading={loading}
        chartOptions={{
          tooltip,
          xAxis: {
            type: "category",
            data: rows.map((row) => row.day),
            boundaryGap: false,
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: {
              show: true,
              interval: 0,
              fontSize: 10,
              margin: 8,
              formatter: (value: string, index: number) =>
                index % stride === 0 ? value : "",
            },
          },
        }}
      >
        <EChartsLineChart.XAxis
          tickFormatter={(value, index) => (index % stride === 0 ? value : "")}
        />
        <EChartsLineChart.YAxis
          hideDots
          tickFormatter={(value) => formatCompactMoney(Number(value))}
        />
        <EChartsLineChart.Grid />
        <EChartsLineChart.Legend
          variant="rounded-square"
          align="right"
          verticalAlign="top"
          isClickable
        />
        <EChartsLineChart.Line
          dataKey="revenue"
          strokeVariant="solid"
          strokeWidth={2}
          isClickable
        >
          <EChartsLineChart.Dot variant="colored-border" />
          <EChartsLineChart.ActiveDot variant="default" />
        </EChartsLineChart.Line>
        <EChartsLineChart.Line
          dataKey="profit"
          strokeVariant="solid"
          strokeWidth={2}
          isClickable
        >
          <EChartsLineChart.Dot variant="colored-border" />
          <EChartsLineChart.ActiveDot variant="default" />
        </EChartsLineChart.Line>
      </EChartsLineChart>
    </div>
  );
}
