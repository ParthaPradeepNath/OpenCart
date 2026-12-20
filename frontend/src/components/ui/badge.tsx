import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/lib/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold tracking-[0.01em] whitespace-nowrap",
  {
    variants: {
      tone: {
        neutral: "bg-surface-muted text-muted-foreground border border-border",
        success: "bg-success-soft text-success",
        danger: "bg-danger-soft text-danger",
        warning: "bg-warning-soft text-warning",
        info: "bg-primary-soft text-primary",
        violet: "bg-violet-soft text-violet",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export type BadgeProps = React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>;

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

const STATUS_TONES: Record<string, VariantProps<typeof badgeVariants>["tone"]> = {
  paid: "success",
  active: "success",
  delivered: "success",
  succeeded: "success",
  shipped: "info",
  draft: "neutral",
  pending: "warning",
  pending_payment: "warning",
  open: "warning",
  refunded: "violet",
  partially_refunded: "violet",
  cancelled: "danger",
  failed: "danger",
  archived: "neutral",
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const tone = STATUS_TONES[status] ?? "neutral";
  const text = label ?? status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return (
    <Badge tone={tone} className="capitalize">
      <span
        className={cn("size-1.5 rounded-full", {
          "bg-success": tone === "success",
          "bg-primary": tone === "info",
          "bg-warning": tone === "warning",
          "bg-danger": tone === "danger",
          "bg-violet": tone === "violet",
          "bg-subtle-foreground": tone === "neutral",
        })}
      />
      {text}
    </Badge>
  );
}
