"use client";

import {
  type ChartConfig,
  EChartsLineChart,
} from "@/admin/components/evilcharts/charts/echarts-line-chart";
import { formatDayMonth } from "@/admin/utils/format";

export type TrafficPoint = { day: string; pageViews: number; visitors: number };

const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export function TrafficLineChart({
  points,
  loading,
}: {
  points: TrafficPoint[];
  loading?: boolean;
}) {
  const config = {
    pageViews: {
      label: "Page views",
      colors: {
        light: ["#6366f1", "#3b82f6", "#06b6d4"],
        dark: ["#818cf8", "#60a5fa", "#22d3ee"],
      },
    },
    visitors: {
      label: "Visitors",
      colors: {
        light: ["#10b981", "#34d399"],
        dark: ["#34d399", "#6ee7b7"],
      },
    },
  } satisfies ChartConfig;

  const rows = points.map((point) => ({
    day: formatDayMonth(point.day),
    pageViews: point.pageViews,
    visitors: point.visitors,
  }));

  const stride = Math.max(1, Math.ceil(rows.length / 8));

  return (
    <div
      className="h-full min-h-[220px] w-full"
      role="img"
      aria-label="Page views and visitors per day"
    >
      <EChartsLineChart
        data={loading ? [] : rows}
        config={config}
        xDataKey="day"
        className="h-full w-full"
        curveType="bump"
        isLoading={loading}
        chartOptions={{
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
          tickFormatter={(value) => compact.format(value)}
        />
        <EChartsLineChart.Grid />
        <EChartsLineChart.Legend
          variant="rounded-square"
          align="right"
          verticalAlign="top"
          isClickable
        />
        <EChartsLineChart.Tooltip />
        <EChartsLineChart.Line
          dataKey="pageViews"
          strokeVariant="solid"
          strokeWidth={2}
          isClickable
        >
          <EChartsLineChart.Dot variant="colored-border" />
          <EChartsLineChart.ActiveDot variant="default" />
        </EChartsLineChart.Line>
        <EChartsLineChart.Line
          dataKey="visitors"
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
