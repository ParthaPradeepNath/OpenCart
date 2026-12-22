"use client";

import { EChartsRadialChart, type ChartConfig } from "@/admin/components/evilcharts/charts/echarts-radial-chart";

export const RADIAL_PALETTES = [
  { light: ["#ff6b6b", "#feca57", "#48dbfb"], dark: ["#ff7979", "#ffeaa7", "#74b9ff"] },
  { light: ["#a29bfe", "#fd79a8", "#fdcb6e"], dark: ["#b8b5ff", "#ff9ff3", "#ffeaa7"] },
  { light: ["#00d2d3", "#54a0ff", "#5f27cd"], dark: ["#01e2e3", "#74b9ff", "#7c3aed"] },
  { light: ["#ff9f43", "#ee5a24", "#b71540"], dark: ["#ffbe76", "#f0932b", "#e74c3c"] },
  { light: ["#1dd1a1", "#10ac84", "#01a3a4"], dark: ["#55efc4", "#00b894", "#00cec9"] },
];

export type CategorySlice = { name: string; revenue: number };

export const radialSlug = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function CategoryRadialChart({ rows, loading }: { rows: CategorySlice[]; loading?: boolean }) {
  const data = rows.map((row) => ({ key: radialSlug(row.name), revenue: Math.round(row.revenue / 100) }));

  const config: ChartConfig = {};
  rows.forEach((row, index) => {
    const palette = RADIAL_PALETTES[index % RADIAL_PALETTES.length]!;
    config[radialSlug(row.name)] = { label: row.name, colors: { light: palette.light, dark: palette.dark } };
  });

  return (
    <EChartsRadialChart className="h-full min-h-[220px] w-full" data={data} nameKey="key" config={config} isLoading={loading}>
      <EChartsRadialChart.Legend align="center" verticalAlign="bottom" />
      <EChartsRadialChart.Tooltip roundness="lg" />
      <EChartsRadialChart.RadialBar dataKey="revenue" barSize={13} showBackground />
    </EChartsRadialChart>
  );
}
