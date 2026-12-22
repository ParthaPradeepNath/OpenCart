"use client";

import { useChartPalette } from "@/admin/components/charts";
import {
  type ChartConfig,
  EChartsBarChart,
} from "@/admin/components/evilcharts/charts/echarts-bar-chart";
import { formatDayMonth } from "@/admin/utils/format";

export type DailyVisitorPoint = {
  day: string;
  pageViews: number;
  visitors: number;
};

const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export function DailyVisitorsBarChart({
  points,
  loading,
}: {
  points: DailyVisitorPoint[];
  loading?: boolean;
}) {
  const palette = useChartPalette();

  const config = {
    pageViews: {
      label: "Page views",
      colors: {
        light: ["#a855f7", "#6366f1", "#3b82f6"],
        dark: ["#f43f5e", "#ec4899", "#a855f7", "#6366f1", "#3b82f6"],
      },
    },
    visitors: {
      label: "Visitors",
      colors: {
        light: ["#10b981", "#34d399", "#6ee7b7"],
        dark: ["#10b981", "#14b8a6", "#06b6d4"],
      },
    },
  } satisfies ChartConfig;

  const rows = points.map((point) => ({
    day: formatDayMonth(point.day),
    pageViews: point.pageViews,
    visitors: point.visitors,
  }));

  const stride = Math.max(1, Math.ceil(rows.length / 6));

  // Own the category axis so the date labels keep a fixed stride instead of
  // ECharts' auto interval thinning a full month down to three ticks.
  const xAxis = {
    type: "category",
    data: rows.map((row) => row.day),
    boundaryGap: true,
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: {
      show: true,
      interval: 0,
      color: palette.subtle,
      fontSize: 10,
      margin: 8,
      formatter: (value: string, index: number) =>
        index % stride === 0 ? value : "",
    },
  };

  return (
    <div
      className="h-full min-h-[178px] w-full"
      role="img"
      aria-label="Page views and visitors per day"
    >
      <EChartsBarChart
        data={loading ? [] : rows}
        config={config}
        xDataKey="day"
        className="h-full w-full"
        barRadius={4}
        barCategoryGap={14}
        animationType="left-to-right"
        isLoading={loading}
        chartOptions={{ xAxis }}
      >
        <EChartsBarChart.Bar
          dataKey="pageViews"
          variant="default"
          isClickable
        />
        <EChartsBarChart.Bar dataKey="visitors" variant="default" isClickable />
        <EChartsBarChart.Grid />
        <EChartsBarChart.Legend
          variant="rounded-square"
          align="right"
          verticalAlign="top"
          isClickable
        />
        <EChartsBarChart.YAxis
          hideDots
          tickFormatter={(value) => compact.format(Number(value))}
        />
        <EChartsBarChart.Tooltip />
      </EChartsBarChart>
    </div>
  );
}
