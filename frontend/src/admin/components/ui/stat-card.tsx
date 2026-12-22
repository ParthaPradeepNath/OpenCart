import type { ComponentType, SVGProps } from "react";

import { Card } from "@/admin/components/ui/card";
import { cn } from "@/utils/cn";

const TONES = {
  primary: {
    card: "from-primary-soft/80",
    chip: "bg-primary-soft text-primary",
  },
  violet: { card: "from-violet-soft/80", chip: "bg-violet-soft text-violet" },
  success: {
    card: "from-success-soft/80",
    chip: "bg-success-soft text-success",
  },
  warning: {
    card: "from-warning-soft/80",
    chip: "bg-warning-soft text-warning",
  },
  danger: { card: "from-danger-soft/80", chip: "bg-danger-soft text-danger" },
} as const;

export type StatTone = keyof typeof TONES;

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "primary",
  className,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  tone?: StatTone;
  className?: string;
}) {
  return (
    <Card
      className={cn(
        "via-surface to-surface relative overflow-hidden bg-gradient-to-br via-40% p-4",
        TONES[tone].card,
        className
      )}
    >
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground text-[11.5px] font-medium">
          {label}
        </p>
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-[10px]",
            TONES[tone].chip
          )}
        >
          <Icon className="size-4" />
        </span>
      </div>
      <p className="tabular mt-1.5 text-[19px] font-semibold tracking-[-0.02em]">
        {value}
      </p>
      {hint ? (
        <p className="text-subtle-foreground mt-0.5 text-[11px]">{hint}</p>
      ) : null}
    </Card>
  );
}
