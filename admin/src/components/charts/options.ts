import { graphic } from "echarts/core";
import { withAlpha, type ChartPalette } from "./palette";
import type { ChartOption } from "./echart";

const FONT = '"Inter Variable", ui-sans-serif, system-ui, sans-serif';

export type TooltipRow = { label: string; value: string; color?: string; dash?: boolean };

export function tooltipCard(
  palette: ChartPalette,
  title: string,
  rows: TooltipRow[],
  options: { titleBold?: boolean; indicator?: "dot" | "line"; inline?: boolean } = {},
) {
  const { titleBold = false, indicator = "dot", inline = false } = options;
  const body = rows
    .map((row) => {
      const marker = row.color
        ? indicator === "line"
          ? `<span style="width:14px;height:2px;border-radius:2px;flex:none;${
              row.dash
                ? `background-image:repeating-linear-gradient(90deg, ${row.color} 0 3.5px, transparent 3.5px 6px);`
                : `background:${row.color};`
            }"></span>`
          : `<span style="width:6px;height:6px;border-radius:999px;background:${row.color};display:inline-block"></span>`
        : "";

      if (inline) {
        return `<div style="display:flex;align-items:center;gap:8px;font-size:12px;margin-top:4px">
          ${marker}
          <span style="font-weight:600;color:${palette.text}">${row.value}</span>
          <span style="color:#8b95a9">${row.label}</span>
        </div>`;
      }

      return `<div style="display:flex;align-items:center;gap:6px;font-size:12px;margin-top:3px">
        ${marker}
        <span style="color:#8b95a9">${row.label}</span>
        <span style="margin-left:auto;font-weight:600;color:${palette.text}">${row.value}</span>
      </div>`;
    })
    .join("");

  return `<div style="background:${palette.surface};border:1px solid ${palette.border};border-radius:12px;padding:9px 11px;box-shadow:0 12px 32px -10px rgba(16,24,40,0.22);font-family:${FONT};min-width:${inline ? 176 : 132}px">
    <div style="${titleBold ? `font-size:12.5px;font-weight:600;color:${palette.text};margin-bottom:2px` : `font-size:10.5px;color:${palette.subtle}`}">${title}</div>${body}</div>`;
}

function baseGrid(_palette: ChartPalette) {
  return { left: 46, right: 14, top: 16, bottom: 22 };
}

function axisCommon(palette: ChartPalette) {
  return {
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: palette.subtle, fontSize: 10.5, fontFamily: FONT, margin: 10 },
  };
}

function niceScale(values: number[]) {
  const max = Math.max(...values, 0);
  if (max <= 0) return { max: 10, interval: 5 };
  const rough = max / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((factor) => factor * magnitude).find((candidate) => candidate >= rough) ?? 10 * magnitude;
  return { max: Math.ceil(max / step) * step, interval: step };
}

export type AreaSeries = {
  key: string;
  label: string;
  values: number[];
  color: string;
  fill?: boolean;
  dashed?: boolean;
  width?: number;
};

export function areaChartOption(
  palette: ChartPalette,
  {
    categories,
    series,
    yFormatter,
    tooltip,
  }: {
    categories: string[];
    series: AreaSeries[];
    yFormatter: (value: number) => string;
    tooltip: (index: number) => string;
  },
): ChartOption {
  const scale = niceScale(series.flatMap((item) => item.values));

  return {
    animationDuration: 420,
    grid: baseGrid(palette),
    tooltip: {
      trigger: "axis",
      confine: true,
      backgroundColor: "transparent",
      borderWidth: 0,
      padding: 0,
      extraCssText: "box-shadow:none;",
      axisPointer: { type: "line", lineStyle: { color: palette.borderStrong, type: "dashed", width: 1 } },
      formatter: (params: unknown) => {
        const list = params as { dataIndex: number }[];
        const index = list[0]?.dataIndex ?? 0;
        return tooltip(index);
      },
    },
    xAxis: {
      type: "category",
      data: categories,
      boundaryGap: false,
      ...axisCommon(palette),
      axisLabel: { ...axisCommon(palette).axisLabel, hideOverlap: true, minMargin: 12 },
    },
    yAxis: {
      type: "value",
      min: 0,
      max: scale.max,
      interval: scale.interval,
      splitLine: { lineStyle: { color: palette.grid, type: [3, 4] } },
      axisLabel: { ...axisCommon(palette).axisLabel, formatter: yFormatter },
    },
    series: series.map((item) => ({
      name: item.label,
      type: "line",
      smooth: 0.35,
      showSymbol: false,
      symbol: "circle",
      symbolSize: 8,
      data: item.values,
      lineStyle: {
        width: item.width ?? (item.dashed ? 1.6 : 2.2),
        color: item.color,
        type: item.dashed ? [5, 4] : "solid",
        cap: "round",
      },
      itemStyle: { color: item.color, borderColor: palette.surface, borderWidth: 2 },
      emphasis: { focus: "series", scale: 1.1 },
      areaStyle: item.fill
        ? {
            color: new graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: withAlpha(item.color, 0.22) },
              { offset: 1, color: withAlpha(item.color, 0) },
            ]),
          }
        : undefined,
      z: item.dashed ? 1 : 2,
    })),
  };
}

export function barChartOption(
  palette: ChartPalette,
  {
    categories,
    values,
    highlight,
    valueFormatter,
    tooltip,
  }: {
    categories: string[];
    values: number[];
    highlight: number;
    valueFormatter: (value: number) => string;
    tooltip: (index: number) => string;
  },
): ChartOption {
  return {
    animationDuration: 380,
    grid: { left: 6, right: 6, top: 26, bottom: 22 },
    tooltip: {
      trigger: "item",
      backgroundColor: "transparent",
      borderWidth: 0,
      padding: 0,
      extraCssText: "box-shadow:none;",
      formatter: (params: unknown) => {
        const point = params as { dataIndex: number };
        return tooltip(point.dataIndex);
      },
    },
    xAxis: {
      type: "category",
      data: categories,
      ...axisCommon(palette),
      axisLabel: { ...axisCommon(palette).axisLabel, margin: 8 },
    },
    yAxis: { type: "value", show: false, splitLine: { show: false } },
    series: [
      {
        type: "bar",
        data: values.map((value, index) => ({
          value,
          itemStyle: {
            color: index === highlight ? palette.primary : withAlpha(palette.borderStrong, palette.isDark ? 0.45 : 0.75),
            borderRadius: [6, 6, 6, 6],
          },
        })),
        barWidth: "46%",
        showBackground: false,
        label: {
          show: true,
          position: "top",
          formatter: (params: unknown) => {
            const point = params as { dataIndex: number; value: number };
            return point.dataIndex === highlight ? valueFormatter(point.value) : "";
          },
          color: palette.text,
          fontSize: 11,
          fontWeight: 600,
          fontFamily: FONT,
          distance: 6,
        },
        emphasis: { itemStyle: { color: palette.primary } },
      },
    ],
  };
}

export function radialRingOption(
  palette: ChartPalette,
  { value, ticks = 44, suffix = "%" }: { value: number; ticks?: number; suffix?: string },
): ChartOption {
  const filled = Math.round((Math.min(Math.max(value, 0), 100) / 100) * ticks);
  const data = Array.from({ length: ticks }, (_, index) => ({
    value: 1,
    itemStyle: {
      color: index < filled ? palette.success : withAlpha(palette.borderStrong, palette.isDark ? 0.5 : 0.9),
      borderRadius: 2,
    },
  }));

  return {
    animationDuration: 500,
    title: {
      text: `${value}${suffix}`,
      left: "center",
      top: "52%",
      textStyle: { fontSize: 30, fontWeight: 600, color: palette.text, fontFamily: FONT },
      textAlign: "center",
    },
    tooltip: { show: false },
    series: [
      {
        type: "pie",
        radius: ["80%", "92%"],
        center: ["50%", "78%"],
        startAngle: 180,
        endAngle: 0,
        minAngle: 1,
        padAngle: 1.6,
        avoidLabelOverlap: false,
        label: { show: false },
        labelLine: { show: false },
        emphasis: { scale: false, scaleSize: 0 },
        silent: true,
        data,
      },
    ],
  };
}

export function gaugeArcOption(palette: ChartPalette, { value }: { value: number; target?: number }): ChartOption {
  return {
    animationDuration: 600,
    series: [
      {
        type: "gauge",
        startAngle: 180,
        endAngle: 0,
        center: ["50%", "72%"],
        radius: "94%",
        min: 0,
        max: 100,
        pointer: { show: false },
        progress: { show: true, width: 12, roundCap: true, itemStyle: { color: palette.success } },
        axisLine: { roundCap: true, lineStyle: { width: 12, color: [[1, withAlpha(palette.borderStrong, 0.55)]] } },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        anchor: { show: false },
        title: { show: false },
        detail: {
          offsetCenter: [0, "-12%"],
          formatter: `{value}%`,
          color: palette.text,
          fontSize: 30,
          fontWeight: 600,
          fontFamily: FONT,
        },
        data: [{ value }],
      },
    ],
  };
}

export function calendarOption(
  palette: ChartPalette,
  { from, to, data, max }: { from: string; to: string; data: { date: string; value: number }[]; max: number },
): ChartOption {
  return {
    animationDuration: 420,
    tooltip: {
      backgroundColor: "transparent",
      borderWidth: 0,
      padding: 0,
      extraCssText: "box-shadow:none;",
      formatter: (params: unknown) => {
        const point = params as { data: { date?: string; value?: number[] } };
        const date = point.data.date ?? "";
        const value = point.data.value?.[1] ?? 0;
        return tooltipCard(palette, date, [{ label: "Visitors", value: value.toLocaleString("en-US") }]);
      },
    },
    visualMap: { show: false },
    calendar: {
      range: [from, to],
      top: 30,
      left: "center",
      cellSize: [26, 22],
      orient: "horizontal",
      itemStyle: { color: palette.surfaceMuted, borderColor: palette.border, borderWidth: 1, borderRadius: 3 },
      dayLabel: { color: palette.subtle, fontSize: 9.5, fontFamily: FONT, firstDay: 1, nameMap: ["S", "M", "T", "W", "T", "F", "S"] },
      monthLabel: { color: palette.subtle, fontSize: 10, fontFamily: FONT, nameMap: "en" },
      yearLabel: { show: false },
      splitLine: { show: false },
    },
    series: [
      {
        type: "heatmap",
        coordinateSystem: "calendar",
        data: data.map((point) => ({
          value: [point.date, point.value],
          itemStyle: {
            borderRadius: 3,
            color:
              point.value === 0
                ? palette.surfaceMuted
                : withAlpha(palette.primary, 0.16 + 0.8 * Math.min(point.value / Math.max(max, 1), 1)),
          },
        })),
        emphasis: { itemStyle: { borderColor: palette.text, borderWidth: 1 } },
      },
    ],
  };
}
