import { useNavigate } from "react-router-dom";

import { useChartPalette } from "@/admin/components/charts";
import { ChartColumn, MoreHorizontal } from "@/admin/components/common/icons";
import { Button } from "@/admin/components/ui/button";
import { Card } from "@/admin/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/admin/components/ui/dropdown";

const TICKS = 46;
const EDGE_TICKS = 7;
const CENTER = 160;
const BASELINE = 156;
const OUTER = 142;
const INNER = 116;
const BOUNDARY = 152;

function tick(index: number, count: number) {
  const angle = Math.PI - (index * Math.PI) / (count - 1);
  const x = Math.cos(angle);
  const y = Math.sin(angle);
  return {
    x1: CENTER + OUTER * x,
    y1: BASELINE - OUTER * y,
    x2: CENTER + INNER * x,
    y2: BASELINE - INNER * y,
  };
}

export function RepeatRate({
  ratePct = 0,
  targetPct = 80,
  loading,
}: {
  ratePct?: number;
  targetPct?: number;
  loading?: boolean;
}) {
  const navigate = useNavigate();
  const palette = useChartPalette();
  const onTrack = ratePct >= targetPct;
  const filled = Math.round(
    (Math.min(Math.max(ratePct, 0), 100) / 100) * TICKS
  );

  return (
    <Card className="animate-rise p-5" style={{ animationDelay: "160ms" }}>
      <div className="flex items-start justify-between">
        <h3 className="text-[18px] font-semibold tracking-[-0.02em]">
          Repeat Customer Rate
        </h3>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="iconSm"
              aria-label="Repeat rate card options"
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

      {loading ? (
        <div className="skeleton mx-auto mt-4 h-[190px] w-full max-w-[320px] rounded-[20px]" />
      ) : (
        <div
          className="relative mx-auto mt-2 w-full max-w-[320px]"
          role="img"
          aria-label={`Repeat customer rate ${ratePct}%, target ${targetPct}%`}
        >
          <svg viewBox="0 0 320 168" className="block w-full" aria-hidden>
            <path
              d={`M ${CENTER - BOUNDARY} ${BASELINE} A ${BOUNDARY} ${BOUNDARY} 0 0 1 ${CENTER + BOUNDARY} ${BASELINE}`}
              fill="none"
              stroke={palette.isDark ? "#26292f" : "#e9ecf1"}
              strokeWidth={1.5}
              strokeLinecap="round"
            />
            {Array.from({ length: TICKS }, (_, index) => {
              const line = tick(index, TICKS);
              const isFilled = index < filled;
              const edge =
                Math.min(index, TICKS - 1 - index) / (EDGE_TICKS - 1);
              const softness = Math.min(edge, 1);
              const blur = (1 - softness) ** 1.2 * 2;
              return (
                <line
                  key={index}
                  {...line}
                  stroke={
                    isFilled
                      ? palette.success
                      : palette.isDark
                        ? "#26292f"
                        : "#eceef2"
                  }
                  strokeOpacity={0.16 + 0.84 * softness ** 1.3}
                  strokeWidth={4.4}
                  strokeLinecap="round"
                  style={
                    blur > 0.05
                      ? { filter: `blur(${blur.toFixed(2)}px)` }
                      : undefined
                  }
                />
              );
            })}
          </svg>

          <div className="relative -mt-[118px] flex flex-col items-center">
            <p className="tabular text-[40px] leading-none font-semibold tracking-[-0.04em]">
              {ratePct}
              <span className="ml-0.5 text-[24px] font-semibold">%</span>
            </p>
            <p className="text-muted-foreground mt-2 text-[12px]">
              {onTrack
                ? "On track for"
                : `${Math.max(targetPct - ratePct, 0)} points from the`}{" "}
              {targetPct}% target
            </p>
            <Button
              variant="secondary"
              size="md"
              onClick={() => navigate("/admin/analytics")}
              className="border-border mt-4 h-10 rounded-[12px] px-6 text-[13px] shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
            >
              Show details
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
