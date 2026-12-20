import { useMemo } from "react";
import { ChartColumn, MoreHorizontal } from "@/components/icons";
import { EChart, gaugeArcOption, useChartPalette } from "@/components/charts";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown";
import { cn } from "@/lib/cn";
import { useNavigate } from "react-router-dom";

export function RepeatRate({ ratePct = 0, targetPct = 80, loading }: { ratePct?: number; targetPct?: number; loading?: boolean }) {
  const navigate = useNavigate();
  const palette = useChartPalette();
  const onTrack = ratePct >= targetPct;
  const option = useMemo(() => gaugeArcOption(palette, { value: ratePct, target: targetPct }), [palette, ratePct, targetPct]);

  return (
    <Card className="animate-rise p-5" style={{ animationDelay: "160ms" }}>
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-[15px] font-semibold tracking-[-0.01em]">Repeat Customer Rate</h3>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="iconSm" aria-label="Repeat rate card options">
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onSelect={() => navigate("/analytics")}>
              <ChartColumn />
              View in Analytics
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mt-1 w-full">
        {loading ? (
          <div className="skeleton mx-auto h-[122px] w-[200px] rounded-xl" />
        ) : (
          <EChart option={option} height={132} ariaLabel={`Repeat customer rate ${ratePct}%, target ${targetPct}%`} />
        )}
      </div>

      <p className="mt-1 text-center text-[11.5px] text-muted-foreground">
        {onTrack ? (
          <>
            On track for <span className="font-medium text-foreground">{targetPct}%</span> target
          </>
        ) : (
          <>
            <span className="font-medium text-warning">{Math.max(targetPct - ratePct, 0)} points</span> from the {targetPct}% target
          </>
        )}
      </p>
      <Button variant="outline" size="sm" onClick={() => navigate("/analytics")} className={cn("mx-auto mt-3 flex h-8 rounded-full px-4 text-[12px]")}>
        Show details
      </Button>
    </Card>
  );
}
