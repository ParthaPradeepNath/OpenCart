import type { WeekdayActivity } from "@opencart/shared";
import { MoreHorizontal } from "@/components/icons";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatCompact } from "@/lib/format";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis } from "recharts";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function WeeklyActivity({ data, peakWeekday, loading }: { data?: WeekdayActivity[]; peakWeekday?: number; loading?: boolean }) {
  const rows = (data ?? []).map((day) => ({ ...day, label: DAYS[day.weekday] ?? "" }));
  const peak = rows.find((day) => day.weekday === peakWeekday);

  return (
    <Card className="animate-rise p-5" style={{ animationDelay: "120ms" }}>
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-[15px] font-semibold tracking-[-0.01em]">Most Day Active</h3>
          <p className="mt-0.5 text-[11.5px] text-subtle-foreground">Visitors by weekday</p>
        </div>
        <Button variant="ghost" size="iconSm" aria-label="Activity options">
          <MoreHorizontal />
        </Button>
      </div>

      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-[22px] font-semibold tracking-[-0.02em] tabular">{peak ? formatCompact(peak.visitors) : "—"}</span>
        <span className="text-[11.5px] text-muted-foreground">on {peak?.label ?? "—"}</span>
      </div>

      <div className="mt-3 h-[156px] w-full">
        {loading ? (
          <div className="skeleton h-full rounded-xl" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} barCategoryGap="28%" margin={{ top: 22, right: 0, left: 0, bottom: 0 }}>
              <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 10.5, fill: "var(--subtle-foreground)" }} tickMargin={6} />
              <Tooltip
                cursor={false}
                content={({ active, payload }) => {
                  const point = payload?.[0]?.payload as (WeekdayActivity & { label: string }) | undefined;
                  if (!active || !point) return null;
                  return (
                    <div className="rounded-[8px] border border-border bg-surface px-2.5 py-1.5 text-[11.5px] shadow-pop">
                      <span className="font-semibold tabular">{point.visitors.toLocaleString()}</span>{" "}
                      <span className="text-muted-foreground">visitors on {point.label}</span>
                    </div>
                  );
                }}
              />
              <Bar dataKey="visitors" radius={[6, 6, 6, 6]} maxBarSize={26} isAnimationActive={false}>
                {rows.map((day) => (
                  <Cell key={day.weekday} fill={day.weekday === peakWeekday ? "var(--primary)" : "var(--surface-muted)"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}
