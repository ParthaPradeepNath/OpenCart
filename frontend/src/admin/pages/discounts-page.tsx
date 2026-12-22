import { useEffect, useState } from "react";

import type { Discount, DiscountStatus, DiscountType } from "@opencart/shared";
import { formatCents } from "@opencart/shared";
import { toast } from "notch-toast";

import {
  BadgePercent,
  Calendar,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  CircleDot,
  CircleX,
  Plus,
  Search,
  Tag,
  Users,
} from "@/admin/components/common/icons";
import { Badge } from "@/admin/components/ui/badge";
import { Button } from "@/admin/components/ui/button";
import { Card } from "@/admin/components/ui/card";
import { EmptyState } from "@/admin/components/ui/empty-state";
import { Input } from "@/admin/components/ui/input";
import { Skeleton } from "@/admin/components/ui/skeleton";
import { StatCard } from "@/admin/components/ui/stat-card";
import { Switch } from "@/admin/components/ui/switch";
import {
  useDiscounts,
  useDiscountSummary,
  useUpdateDiscount,
} from "@/admin/features/discounts/api";
import { DiscountSheet } from "@/admin/features/discounts/components/discount-sheet";
import { cn } from "@/utils/cn";
import { formatDate, formatNumber } from "@/admin/utils/format";

const PAGE_SIZE = 12;

const STATUS_TONE: Record<
  DiscountStatus,
  "success" | "info" | "warning" | "neutral" | "danger"
> = {
  active: "success",
  scheduled: "info",
  expired: "neutral",
  disabled: "neutral",
};

const STATUS_ICON = {
  active: CircleCheck,
  scheduled: CircleDot,
  expired: CircleX,
  disabled: CircleDashed,
} as const;

const TYPE_LABEL: Record<DiscountType, string> = {
  percent: "Percent",
  fixed: "Fixed",
  free_shipping: "Free shipping",
};

function valueLabel(discount: Discount) {
  if (discount.type === "percent") return `${discount.value}%`;
  if (discount.type === "fixed") return formatCents(discount.value);
  return "Free shipping";
}

export function DiscountsPage() {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Discount | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => setPage(1), [debounced, status]);

  const { data, isLoading } = useDiscounts({
    page,
    pageSize: PAGE_SIZE,
    q: debounced || undefined,
    status: status || undefined,
  });
  const { data: summary } = useDiscountSummary();
  const update = useUpdateDiscount();

  const openCreate = () => {
    setEditing(null);
    setSheetOpen(true);
  };

  const openEdit = (discount: Discount) => {
    setEditing(discount);
    setSheetOpen(true);
  };

  const toggle = async (discount: Discount, enabled: boolean) => {
    try {
      await update.mutateAsync({ id: discount.id, input: { enabled } });
      toast.success(`${discount.code} ${enabled ? "enabled" : "paused"}`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn’t update the code"
      );
    }
  };

  const total = data?.total ?? 0;

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">
            Discounts
          </h1>
        </div>
        <Button
          variant="primary"
          size="sm"
          className="h-9 gap-1.5"
          onClick={openCreate}
        >
          <Plus className="size-4" />
          Create code
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Active codes",
            value: summary?.active,
            icon: CircleCheck,
            tone: "success" as const,
          },
          {
            label: "Scheduled",
            value: summary?.scheduled,
            icon: Calendar,
            tone: "violet" as const,
          },
          {
            label: "Redemptions",
            value: summary?.redemptions,
            icon: Users,
            tone: "primary" as const,
          },
          {
            label: "Total codes",
            value: summary?.total,
            icon: Tag,
            tone: "warning" as const,
          },
        ].map((tile) => (
          <StatCard
            key={tile.label}
            label={tile.label}
            value={tile.value === undefined ? "—" : formatNumber(tile.value)}
            icon={tile.icon}
            tone={tile.tone}
          />
        ))}
      </div>

      <Card className="overflow-visible border-0 bg-transparent shadow-none">
        <div className="flex flex-wrap items-center gap-2 py-3">
          <div className="relative w-full max-w-[240px]">
            <Search className="text-subtle-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search code"
              className="h-9 pl-9"
              aria-label="Search discount codes"
            />
          </div>
          <div className="border-border bg-surface-muted/60 flex items-center rounded-[9px] border p-0.5">
            {[
              { value: "", label: "All" },
              { value: "active", label: "Active" },
              { value: "scheduled", label: "Scheduled" },
              { value: "expired", label: "Expired" },
              { value: "disabled", label: "Paused" },
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatus(tab.value)}
                className={cn(
                  "h-7 rounded-[7px] px-2.5 text-[12px] font-medium transition-colors",
                  status === tab.value
                    ? "bg-surface text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.08)]"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="text-subtle-foreground ml-auto text-[11.5px]">
            <span className="text-foreground tabular font-medium">
              {formatNumber(total)}
            </span>{" "}
            codes
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="flush-table w-full min-w-[880px] border-collapse text-left">
            <thead>
              <tr>
                {[
                  "Code",
                  "Type",
                  "Value",
                  "Minimum",
                  "Used",
                  "Window",
                  "Status",
                  "",
                ].map((label, index) => (
                  <th
                    key={`${label}-${index}`}
                    className="text-subtle-foreground px-4 py-2.5 text-[10.5px] font-semibold tracking-[0.06em] uppercase"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading && !data ? (
                Array.from({ length: 6 }).map((_, index) => (
                  <tr key={index} className="">
                    {Array.from({ length: 8 }).map((__, cell) => (
                      <td key={cell} className="px-4 py-3">
                        <Skeleton
                          className={cn("h-3", cell === 0 ? "w-24" : "w-16")}
                        />
                      </td>
                    ))}
                  </tr>
                ))
              ) : (data?.items ?? []).length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8">
                    <EmptyState
                      icon={<BadgePercent className="size-5" />}
                      title="No discount codes yet"
                      description="Create a percent, fixed or free-shipping code and watch it preview as you type."
                      action={
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={openCreate}
                        >
                          <Plus className="size-4" /> Create code
                        </Button>
                      }
                    />
                  </td>
                </tr>
              ) : (
                (data?.items ?? []).map((discount) => (
                  <tr
                    key={discount.id}
                    onClick={() => openEdit(discount)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") openEdit(discount);
                    }}
                    tabIndex={0}
                    role="link"
                    aria-label={`Edit code ${discount.code}`}
                    className="focus-visible:bg-surface-hover cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3">
                      <span className="border-primary/35 bg-primary-soft/60 text-primary inline-flex rounded-[7px] border border-dashed px-2 py-0.5 text-[12px] font-semibold tracking-wide">
                        {discount.code}
                      </span>
                    </td>
                    <td className="text-muted-foreground px-4 py-3 text-[12.5px]">
                      {TYPE_LABEL[discount.type]}
                    </td>
                    <td className="tabular px-4 py-3 text-[12.5px] font-medium">
                      {valueLabel(discount)}
                    </td>
                    <td className="text-muted-foreground tabular px-4 py-3 text-[12.5px]">
                      {discount.minSpendCents === 0
                        ? "—"
                        : formatCents(discount.minSpendCents)}
                    </td>
                    <td className="text-muted-foreground tabular px-4 py-3 text-[12.5px]">
                      {formatNumber(discount.usedCount)}
                      {discount.usageLimit
                        ? ` / ${formatNumber(discount.usageLimit)}`
                        : ""}
                    </td>
                    <td className="text-muted-foreground tabular px-4 py-3 text-[12px]">
                      {formatDate(discount.startsAt, { year: undefined })} –{" "}
                      {discount.endsAt
                        ? formatDate(discount.endsAt, { year: undefined })
                        : "open"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={STATUS_TONE[discount.status]}
                        icon={STATUS_ICON[discount.status]}
                        className="capitalize"
                      >
                        {discount.status}
                      </Badge>
                    </td>
                    <td
                      className="px-2 py-3"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <Switch
                        checked={discount.enabled}
                        aria-label={`Toggle ${discount.code}`}
                        onCheckedChange={(checked) =>
                          void toggle(discount, checked)
                        }
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between py-3">
          <p className="text-muted-foreground text-[11.5px]">
            Page{" "}
            <span className="text-foreground tabular font-medium">{page}</span>{" "}
            of{" "}
            <span className="text-foreground tabular font-medium">
              {data?.pageCount ?? 1}
            </span>
          </p>
          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="iconSm"
              aria-label="Previous page"
              disabled={page <= 1}
              onClick={() => setPage((value) => value - 1)}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="secondary"
              size="iconSm"
              aria-label="Next page"
              disabled={page >= (data?.pageCount ?? 1)}
              onClick={() => setPage((value) => value + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      </Card>

      <DiscountSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        discount={editing}
      />
    </div>
  );
}
