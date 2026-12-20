import type { Discount, DiscountStatus, DiscountType } from "@opencart/shared";
import { formatCents } from "@opencart/shared";
import { useEffect, useState } from "react";
import { BadgePercent, Plus, Search } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/cn";
import { formatDate, formatNumber } from "@/lib/format";
import { toast } from "notch-toast";
import { useDiscounts, useDiscountSummary, useUpdateDiscount } from "./api";
import { DiscountSheet } from "./discount-sheet";

const PAGE_SIZE = 12;

const STATUS_TONE: Record<DiscountStatus, "success" | "info" | "warning" | "neutral" | "danger"> = {
  active: "success",
  scheduled: "info",
  expired: "neutral",
  disabled: "neutral",
};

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

  const { data, isLoading } = useDiscounts({ page, pageSize: PAGE_SIZE, q: debounced || undefined, status: status || undefined });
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
      toast.error(error instanceof Error ? error.message : "Couldn’t update the code");
    }
  };

  const total = data?.total ?? 0;

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Discounts</h1>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">Codes, rules and usage across the store.</p>
        </div>
        <Button variant="primary" size="sm" className="h-9 gap-1.5" onClick={openCreate}>
          <Plus className="size-4" />
          Create code
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Active codes", value: summary?.active },
          { label: "Scheduled", value: summary?.scheduled },
          { label: "Redemptions", value: summary?.redemptions },
          { label: "Total codes", value: summary?.total },
        ].map((tile) => (
          <Card key={tile.label} className="p-4">
            <p className="text-[11.5px] font-medium text-muted-foreground">{tile.label}</p>
            <p className="mt-1.5 text-[19px] font-semibold tracking-[-0.02em] tabular">{tile.value === undefined ? "—" : formatNumber(tile.value)}</p>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
          <div className="relative w-full max-w-[240px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle-foreground" />
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search code" className="h-9 pl-9" aria-label="Search discount codes" />
          </div>
          <div className="flex items-center rounded-[9px] border border-border bg-surface-muted/60 p-0.5">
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
                  status === tab.value ? "bg-surface text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.08)]" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="ml-auto text-[11.5px] text-subtle-foreground">
            <span className="font-medium text-foreground tabular">{formatNumber(total)}</span> codes
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-surface-muted/40">
                {["Code", "Type", "Value", "Minimum", "Used", "Window", "Status", ""].map((label, index) => (
                  <th
                    key={`${label}-${index}`}
                    className={cn(
                      "px-4 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-subtle-foreground",
                      (label === "Value" || label === "Used") && "text-right",
                    )}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading && !data ? (
                Array.from({ length: 6 }).map((_, index) => (
                  <tr key={index} className="border-b border-border last:border-0">
                    {Array.from({ length: 8 }).map((__, cell) => (
                      <td key={cell} className="px-4 py-3">
                        <Skeleton className={cn("h-3", cell === 0 ? "w-24" : "w-16")} />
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
                        <Button variant="primary" size="sm" onClick={openCreate}>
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
                    className="cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-surface-hover/60 focus-visible:bg-surface-hover"
                  >
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-[7px] border border-dashed border-primary/35 bg-primary-soft/60 px-2 py-0.5 text-[12px] font-semibold tracking-wide text-primary">
                        {discount.code}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[12.5px] text-muted-foreground">{TYPE_LABEL[discount.type]}</td>
                    <td className="px-4 py-3 text-right text-[12.5px] font-medium tabular">{valueLabel(discount)}</td>
                    <td className="px-4 py-3 text-[12.5px] text-muted-foreground tabular">
                      {discount.minSpendCents === 0 ? "—" : formatCents(discount.minSpendCents)}
                    </td>
                    <td className="px-4 py-3 text-right text-[12.5px] text-muted-foreground tabular">
                      {formatNumber(discount.usedCount)}
                      {discount.usageLimit ? ` / ${formatNumber(discount.usageLimit)}` : ""}
                    </td>
                    <td className="px-4 py-3 text-[12px] text-muted-foreground tabular">
                      {formatDate(discount.startsAt, { year: undefined })} – {discount.endsAt ? formatDate(discount.endsAt, { year: undefined }) : "open"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={STATUS_TONE[discount.status]} className="capitalize">
                        {discount.status}
                      </Badge>
                    </td>
                    <td className="px-2 py-3" onClick={(event) => event.stopPropagation()}>
                      <Switch
                        checked={discount.enabled}
                        aria-label={`Toggle ${discount.code}`}
                        onCheckedChange={(checked) => void toggle(discount, checked)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-border px-4 py-3">
          <p className="text-[11.5px] text-muted-foreground">
            Page <span className="font-medium text-foreground tabular">{page}</span> of{" "}
            <span className="font-medium text-foreground tabular">{data?.pageCount ?? 1}</span>
          </p>
          <div className="flex items-center gap-1.5">
            <Button variant="secondary" size="sm" className="h-8" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
              Previous
            </Button>
            <Button variant="secondary" size="sm" className="h-8" disabled={page >= (data?.pageCount ?? 1)} onClick={() => setPage((value) => value + 1)}>
              Next
            </Button>
          </div>
        </div>
      </Card>

      <DiscountSheet open={sheetOpen} onOpenChange={setSheetOpen} discount={editing} />
    </div>
  );
}
