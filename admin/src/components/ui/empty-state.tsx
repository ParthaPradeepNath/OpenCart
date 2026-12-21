import type * as React from "react";

import { cn } from "@/utils/cn";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "border-border-strong bg-surface-muted/40 flex flex-col items-center justify-center gap-2 rounded-[14px] border border-dashed px-6 py-12 text-center",
        className
      )}
    >
      {icon ? (
        <div className="bg-surface text-muted-foreground shadow-card mb-1 grid size-11 place-items-center rounded-full">
          {icon}
        </div>
      ) : null}
      <p className="text-foreground text-sm font-semibold">{title}</p>
      {description ? (
        <p className="text-muted-foreground max-w-sm text-[13px]">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
