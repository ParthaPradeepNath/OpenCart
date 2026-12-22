"use client";

import { EChartsPieChart, type ChartConfig } from "@/admin/components/evilcharts/charts/echarts-pie-chart";

export const CHANNEL_PALETTES = [
  { light: ["#3b82f6"], dark: ["#60a5fa"] },
  { light: ["#10b981"], dark: ["#34d399"] },
  { light: ["#f59e0b"], dark: ["#fbbf24"] },
  { light: ["#8b5cf6"], dark: ["#a78bfa"] },
  { light: ["#6b7280"], dark: ["#9ca3af"] },
];

export type ChannelSlice = { channel: string; label: string; revenue: number };

export function ChannelPieChart({
  rows,
  loading,
  chartOptions,
}: {
  rows: ChannelSlice[];
  loading?: boolean;
  chartOptions?: Record<string, unknown>;
}) {
  const config: ChartConfig = {};
  rows.forEach((row, index) => {
    const palette = CHANNEL_PALETTES[index % CHANNEL_PALETTES.length]!;
    config[row.channel] = { label: row.label, colors: { light: palette.light, dark: palette.dark } };
  });

  return (
    <EChartsPieChart
      className="h-full min-h-[260px] w-full"
      data={rows}
      dataKey="revenue"
      nameKey="channel"
      config={config}
      isLoading={loading}
      chartOptions={chartOptions}
    >
      <EChartsPieChart.Tooltip />
      <EChartsPieChart.Pie outerRadius="65%" paddingAngle={2} cornerRadius={4} isClickable>
        <EChartsPieChart.Label position="outside" />
      </EChartsPieChart.Pie>
    </EChartsPieChart>
  );
}
