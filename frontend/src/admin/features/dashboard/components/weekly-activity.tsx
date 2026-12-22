import { useMemo } from "react";
import { useNavigate } from "react-router-dom";

import type { WeekdayActivity } from "@opencart/shared";

import {
  barChartOption,
  EChart,
  tooltipCard,
  useChartPalette,
} from "@/admin/components/charts";
import { ChartColumn, MoreHorizontal } from "@/admin/components/common/icons";
import { Button } from "@/admin/components/ui/button";
import { Card } from "@/admin/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/admin/components/ui/dropdown";
import { formatCompact } from "@/admin/utils/format";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function WeeklyActivity({
  data,
  peakWeekday,
  loading,
}: {
  data?: WeekdayActivity[];
  peakWeekday?: number;
  loading?: boolean;
}) {
  const navigate = useNavigate();
  const palette = useChartPalette();
  const rows = (data ?? []).map((day) => ({
    ...day,
    label: DAYS[day.weekday] ?? "",
  }));
  const peak = rows.find((day) => day.weekday === peakWeekday);

  const option = useMemo(
    () =>
      barChartOption(palette, {
        categories: rows.map((day) => day.label),
        values: rows.map((day) => day.visitors),
        highlight: peakWeekday ?? -1,
        valueFormatter: (value) => formatCompact(value),
        tooltip: (index) => {
          const day = rows[index];
          if (!day) return "";
          return tooltipCard(palette, `${day.label}`, [
            {
              label: "Visitors",
              value: day.visitors.toLocaleString("en-US"),
              color: palette.primary,
            },
          ]);
        },
      }),
    [palette, rows, peakWeekday]
  );

  return (
    <Card className="animate-rise p-5" style={{ animationDelay: "120ms" }}>
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-[15px] font-semibold tracking-[-0.01em]">
            Most Day Active
          </h3>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="iconSm"
              aria-label="Activity card options"
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onSelect={() => navigate("/admin/analytics")}>
              <ChartColumn />
              View in Analytics
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mt-2 flex items-baseline gap-2">
        <span className="tabular text-[22px] font-semibold tracking-[-0.02em]">
          {peak ? formatCompact(peak.visitors) : "—"}
        </span>
        <span className="text-muted-foreground text-[11.5px]">
          on {peak?.label ?? "—"}
        </span>
      </div>

      <div className="mt-3 w-full">
        {loading ? (
          <div className="skeleton h-[156px] rounded-[20px]" />
        ) : (
          <EChart
            option={option}
            height={156}
            ariaLabel="Visitors by weekday with the busiest day highlighted"
          />
        )}
      </div>
    </Card>
  );
}
