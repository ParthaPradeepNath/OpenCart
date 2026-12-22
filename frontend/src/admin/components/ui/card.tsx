import type * as React from "react";

import { cn } from "@/utils/cn";

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "border-border bg-surface shadow-card rounded-[16px] border",
        className
      )}
      {...props}
    />
  );
}
