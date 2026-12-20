import { MoreHorizontal } from "@/components/icons";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

const TICKS = 44;

export function RepeatRate({ ratePct = 0, targetPct = 80, loading }: { ratePct?: number; targetPct?: number; loading?: boolean }) {
  const filled = Math.round((Math.min(ratePct, 100) / 100) * TICKS);
  const onTrack = ratePct >= targetPct;

  return (
    <Card className="animate-rise p-5" style={{ animationDelay: "160ms" }}>
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-[15px] font-semibold tracking-[-0.01em]">Repeat Customer Rate</h3>
          <p className="mt-0.5 text-[11.5px] text-subtle-foreground">Customers with 2+ orders</p>
        </div>
        <Button variant="ghost" size="iconSm" aria-label="Repeat rate options">
          <MoreHorizontal />
        </Button>
      </div>

      <div className="relative mt-3 grid place-items-center">
        {loading ? (
          <div className="skeleton h-[122px] w-[200px] rounded-xl" />
        ) : (
          <svg viewBox="0 0 200 122" className="w-full max-w-[210px]" role="img" aria-label={`Repeat customer rate ${ratePct}%, target ${targetPct}%`}>
            {Array.from({ length: TICKS }).map((_, index) => {
              const angle = Math.PI - (index / (TICKS - 1)) * Math.PI;
              const inner = 58;
              const outer = 70;
              const cx = 100;
              const cy = 98;
              const x1 = cx + Math.cos(angle) * inner;
              const y1 = cy - Math.sin(angle) * inner;
              const x2 = cx + Math.cos(angle) * outer;
              const y2 = cy - Math.sin(angle) * outer;
              const active = index < filled;
              return (
                <line
                  key={index}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={active ? "var(--success)" : "var(--border-strong)"}
                  strokeWidth={active ? 3.4 : 2.6}
                  strokeLinecap="round"
                  opacity={active ? 1 - index / (TICKS * 3.4) : 1}
                />
              );
            })}
            <text x="100" y="86" textAnchor="middle" className="fill-[var(--foreground)]" style={{ fontSize: 30, fontWeight: 600, letterSpacing: "-0.03em" }}>
              {ratePct}%
            </text>
          </svg>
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
      <Button variant="outline" size="sm" className={cn("mx-auto mt-3 flex h-8 rounded-full px-4 text-[12px]")}>
        Show details
      </Button>
    </Card>
  );
}
