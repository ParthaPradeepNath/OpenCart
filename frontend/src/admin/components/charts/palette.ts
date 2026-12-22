import { useEffect, useState } from "react";

import { useTheme } from "@/components/common/theme-provider";

export type ChartPalette = {
  primary: string;
  success: string;
  danger: string;
  warning: string;
  violet: string;
  text: string;
  subtle: string;
  grid: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  borderStrong: string;
  isDark: boolean;
};

function read(): ChartPalette {
  const scope = document.querySelector(".admin-shell") ?? document.documentElement;
  const styles = getComputedStyle(scope);
  const value = (name: string, fallback: string) =>
    styles.getPropertyValue(name).trim() || fallback;
  return {
    primary: value("--primary", "#2c6bfa"),
    success: value("--success", "#0f9d58"),
    danger: value("--danger", "#e5484d"),
    warning: value("--warning", "#e08a2e"),
    violet: value("--violet", "#7c5cfc"),
    text: value("--foreground", "#0e1524"),
    subtle: value("--subtle-foreground", "#97a0b2"),
    grid: value("--grid-line", "#eef1f6"),
    surface: value("--surface", "#ffffff"),
    surfaceMuted: value("--surface-muted", "#f7f8fb"),
    border: value("--border", "#e9ecf2"),
    borderStrong: value("--border-strong", "#dde1ea"),
    isDark: document.documentElement.classList.contains("dark"),
  };
}

export function useChartPalette(): ChartPalette {
  const { resolvedTheme } = useTheme();
  const [palette, setPalette] = useState<ChartPalette>(() => read());

  useEffect(() => {
    const frame = requestAnimationFrame(() => setPalette(read()));
    return () => cancelAnimationFrame(frame);
  }, [resolvedTheme]);

  return palette;
}

export function withAlpha(color: string, alpha: number): string {
  const hex = color.replace("#", "");
  if (hex.length === 6) {
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return color;
}
