import type * as React from "react";
import type { ComponentType, SVGProps } from "react";

import { cva, type VariantProps } from "class-variance-authority";

import {
  CircleCheck,
  CircleDashed,
  CircleDot,
  CirclePause,
  CircleX,
  RotateCcw,
} from "@/admin/components/common/icons";
import { cn } from "@/utils/cn";

const badgeVariants = cva(
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-medium leading-none tabular",
  {
    variants: {
      tone: {
        neutral: "bg-surface-muted text-muted-foreground",
        success: "bg-success-soft text-success",
        danger: "bg-danger-soft text-danger",
        warning: "bg-warning-soft text-warning",
        info: "bg-primary-soft text-primary",
        violet: "bg-violet-soft text-violet",
      },
    },
    defaultVariants: { tone: "neutral" },
  }
);

export type BadgeProps = React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    icon?: ComponentType<SVGProps<SVGSVGElement>>;
  };

export function Badge({
  className,
  tone,
  icon: Icon,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      data-badge
      className={cn(badgeVariants({ tone }), className)}
      {...props}
    >
      {Icon ? <Icon className="size-3.5 shrink-0" /> : null}
      {children}
    </span>
  );
}

const STATUS_TONES: Record<string, VariantProps<typeof badgeVariants>["tone"]> =
  {
    paid: "success",
    active: "success",
    delivered: "success",
    succeeded: "success",
    published: "success",
    shipped: "info",
    draft: "neutral",
    unassigned: "neutral",
    pending: "warning",
    pending_payment: "warning",
    open: "warning",
    refunded: "violet",
    partially_refunded: "violet",
    cancelled: "danger",
    failed: "danger",
    archived: "neutral",
    disabled: "neutral",
  };

const STATUS_ICONS: Record<string, ComponentType<SVGProps<SVGSVGElement>>> = {
  paid: CircleCheck,
  delivered: CircleCheck,
  succeeded: CircleCheck,
  active: CircleCheck,
  published: CircleCheck,
  shipped: CircleDot,
  open: CircleDot,
  pending: CirclePause,
  pending_payment: CirclePause,
  draft: CircleDashed,
  unassigned: CircleDashed,
  archived: CircleDashed,
  disabled: CircleDashed,
  cancelled: CircleX,
  failed: CircleX,
  refunded: RotateCcw,
  partially_refunded: RotateCcw,
};

export function StatusBadge({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const tone = STATUS_TONES[status] ?? "neutral";
  const Icon = STATUS_ICONS[status] ?? CircleDashed;
  const text =
    label ?? status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return (
    <Badge tone={tone} icon={Icon} className="capitalize">
      {text}
    </Badge>
  );
}
