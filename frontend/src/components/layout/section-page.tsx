import { Link } from "react-router-dom";
import { ArrowUpRight, Inbox } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export function SectionPage({
  title,
  description,
  step,
  emptyTitle,
  emptyDescription,
  primaryAction,
}: {
  title: string;
  description: string;
  step: string;
  emptyTitle: string;
  emptyDescription: string;
  primaryAction?: { label: string; to: string };
}) {
  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">{title}</h1>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">{description}</p>
        </div>
        <span className="rounded-md border border-border bg-surface px-2 py-1 text-[11px] font-medium text-muted-foreground">
          Build step {step}
        </span>
      </div>

      <EmptyState
        icon={<Inbox className="size-5" />}
        title={emptyTitle}
        description={emptyDescription}
        className="py-20"
        action={
          primaryAction ? (
            <Link to={primaryAction.to} className={buttonVariants({ variant: "primary", size: "sm" })}>
              {primaryAction.label}
              <ArrowUpRight className="size-3.5" />
            </Link>
          ) : null
        }
      />
    </div>
  );
}
