"use client";

import { tooltipCard, useChartPalette } from "@/admin/components/charts";
import {
  type ChartConfig,
  EChartsRadialChart,
} from "@/admin/components/evilcharts/charts/echarts-radial-chart";
import { formatNumber } from "@/admin/utils/format";

import { RADIAL_PALETTES, radialSlug } from "./category-radial-echarts-chart";

export type FunnelStage = { key: string; label: string; count: number };

export function FunnelRadialChart({
  stages,
  loading,
}: {
  stages: FunnelStage[];
  loading?: boolean;
}) {
  const palette = useChartPalette();

  // The funnel drops three orders of magnitude between "Product interest" and
  // "Checkout started", so the arcs are scaled logarithmically — a linear scale
  // leaves every stage after the second as an invisible sliver. The tooltip and
  // the legend still report the real session counts.
  const data = stages.map((stage) => ({
    key: radialSlug(stage.key),
    value: Math.log10(stage.count + 1),
  }));

  const config: ChartConfig = {};
  stages.forEach((stage, index) => {
    const colors = RADIAL_PALETTES[index % RADIAL_PALETTES.length]!;
    config[radialSlug(stage.key)] = {
      label: stage.label,
      colors: { light: colors.light, dark: colors.dark },
    };
  });

  const tooltip = {
    backgroundColor: "transparent",
    borderWidth: 0,
    padding: 0,
    extraCssText: "box-shadow:none;",
    formatter: (params: unknown) => {
      const point = (Array.isArray(params) ? params[0] : params) as {
        dataIndex?: number;
      } | null;
      const stage = stages[point?.dataIndex ?? -1];
      if (!stage) return "";
      return tooltipCard(palette, stage.label, [
        {
          label: "Sessions",
          value: formatNumber(stage.count),
          color: palette.primary,
        },
      ]);
    },
  };

  return (
    <EChartsRadialChart
      className="h-full min-h-[220px] w-full"
      data={data}
      nameKey="key"
      config={config}
      isLoading={loading}
      chartOptions={{ tooltip }}
    >
      <EChartsRadialChart.Legend align="center" verticalAlign="bottom" />
      <EChartsRadialChart.Tooltip roundness="lg" />
      <EChartsRadialChart.RadialBar
        dataKey="value"
        barSize={13}
        showBackground
      />
    </EChartsRadialChart>
  );
}
