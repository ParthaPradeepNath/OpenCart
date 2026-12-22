import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import type { CustomerSegment } from "@opencart/shared";
import { CUSTOMER_SEGMENT_LABEL, formatCents } from "@opencart/shared";
import { toast } from "notch-toast";

import {
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
  Users,
} from "@/admin/components/common/icons";
import { Avatar } from "@/admin/components/ui/avatar";
import { Badge } from "@/admin/components/ui/badge";
import { Button } from "@/admin/components/ui/button";
import { Card } from "@/admin/components/ui/card";
import { EmptyState } from "@/admin/components/ui/empty-state";
import { Input } from "@/admin/components/ui/input";
import { Skeleton } from "@/admin/components/ui/skeleton";
import { useCustomers } from "@/admin/features/customers/api";
import { cn } from "@/utils/cn";
import { formatDate, formatNumber } from "@/admin/utils/format";

const PAGE_SIZE = 12;

const SEGMENTS: { value: "" | CustomerSegment; label: string }[] = [
  { value: "", label: "All" },
  { value: "retailer", label: "Retailers" },
  { value: "distributor", label: "Distributors" },
  { value: "wholesaler", label: "Wholesalers" },
];

export function CustomersPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [segment, setSegment] = useState<"" | CustomerSegment>("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => setPage(1), [debounced, segment]);

  const { data, isLoading, isError, refetch } = useCustomers({
    page,
    pageSize: PAGE_SIZE,
    q: debounced || undefined,
    segment: segment || undefined,
  });

  const exportCsv = () => {
    if (!data?.items.length) {
      toast.error("Nothing to export on this page");
      return;
    }
    const rows: (string | number)[][] = [
      [
        "Name",
        "Email",
        "Segment",
        "Orders",
        "Spent (INR)",
        "Last order",
        "Tags",
        "Marketing consent",
      ],
    ];
    for (const customer of data.items) {
      rows.push([
        customer.name,
        customer.email,
        CUSTOMER_SEGMENT_LABEL[customer.segment],
        customer.orderCount,
        (customer.spentCents / 100).toFixed(2),
        customer.lastOrderAt
          ? new Date(customer.lastOrderAt).toISOString().slice(0, 10)
          : "",
        customer.tags.join(" "),
        customer.emailOptIn ? "yes" : "no",
      ]);
    }
    const csv = rows
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `customers-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${data.items.length} customers`);
  };

  const total = data?.total ?? 0;
  const first = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">
            Customers
          </h1>
        </div>
        <Button
          variant="secondary"
          size="sm"
          className="bg-surface h-9 gap-1.5"
          onClick={exportCsv}
        >
          <Download className="size-4" />
          Export page
        </Button>
      </div>

      <Card className="overflow-visible border-0 bg-transparent shadow-none">
        <div className="flex flex-wrap items-center gap-2 py-3">
          <div className="relative w-full max-w-[260px]">
            <Search className="text-subtle-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or email"
              className="h-9 pl-9"
              aria-label="Search customers"
            />
          </div>
          <div className="border-border bg-surface-muted/60 flex items-center rounded-[9px] border p-0.5">
            {SEGMENTS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setSegment(tab.value)}
                className={cn(
                  "h-7 rounded-[7px] px-2.5 text-[12px] font-medium transition-colors",
                  segment === tab.value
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
            customers
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="flush-table w-full min-w-[860px] border-collapse text-left">
            <thead>
              <tr>
                {[
                  "Customer",
                  "Segment",
                  "Orders",
                  "Spent",
                  "Last order",
                  "Tags",
                ].map((label) => (
                  <th
                    key={label}
                    className="text-subtle-foreground px-4 py-2.5 text-[10.5px] font-semibold tracking-[0.06em] uppercase"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isError ? (
                <tr>
                  <td
                    colSpan={6}
                    className="text-muted-foreground px-4 py-10 text-center text-[13px]"
                  >
                    Couldn’t load customers.{" "}
                    <button
                      type="button"
                      onClick={() => void refetch()}
                      className="text-primary font-medium hover:underline"
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              ) : isLoading && !data ? (
                Array.from({ length: 8 }).map((_, index) => (
                  <tr key={index} className="">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Skeleton className="size-8 rounded-full" />
                        <div className="space-y-1.5">
                          <Skeleton className="h-3 w-32" />
                          <Skeleton className="h-2.5 w-40" />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-3 w-20" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-3 w-8" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-3 w-16" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-3 w-20" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-5 w-12 rounded-[12px]" />
                    </td>
                  </tr>
                ))
              ) : (data?.items ?? []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8">
                    <EmptyState
                      icon={<Users className="size-5" />}
                      title={
                        debounced || segment
                          ? "No customers match those filters"
                          : "No customers yet"
                      }
                      description={
                        debounced || segment
                          ? "Try a different name, email or segment."
                          : "Customers appear here after their first order."
                      }
                    />
                  </td>
                </tr>
              ) : (
                (data?.items ?? []).map((customer) => (
                  <tr
                    key={customer.id}
                    onClick={() => navigate(`/customers/${customer.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter")
                        navigate(`/customers/${customer.id}`);
                    }}
                    tabIndex={0}
                    role="link"
                    aria-label={`Open ${customer.name}`}
                    className="focus-visible:bg-surface-hover cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={customer.name} size={32} />
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] font-medium">
                            {customer.name}
                            {customer.anonymisedAt ? (
                              <span className="text-subtle-foreground ml-1.5 text-[10.5px] font-normal">
                                anonymised
                              </span>
                            ) : null}
                          </p>
                          <p className="text-subtle-foreground truncate text-[11px]">
                            {customer.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-muted-foreground text-[12.5px] capitalize">
                        {CUSTOMER_SEGMENT_LABEL[customer.segment]}
                      </span>
                    </td>
                    <td className="text-muted-foreground tabular px-4 py-3 text-[12.5px]">
                      {customer.orderCount}
                    </td>
                    <td className="tabular px-4 py-3 text-[12.5px] font-medium">
                      {formatCents(customer.spentCents)}
                    </td>
                    <td className="text-muted-foreground tabular px-4 py-3 text-[12.5px]">
                      {customer.lastOrderAt
                        ? formatDate(customer.lastOrderAt, { year: undefined })
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {customer.tags.length === 0 ? (
                          <span className="text-subtle-foreground text-[11.5px]">
                            —
                          </span>
                        ) : null}
                        {customer.tags.slice(0, 2).map((tag) => (
                          <Badge key={tag} tone="info">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between py-3">
          <p className="text-muted-foreground text-[11.5px]">
            Showing{" "}
            <span className="text-foreground tabular font-medium">
              {first}–{last}
            </span>{" "}
            of{" "}
            <span className="text-foreground tabular font-medium">{total}</span>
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
            <span className="text-muted-foreground tabular px-1 text-[11.5px]">
              {page} / {data?.pageCount ?? 1}
            </span>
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
    </div>
  );
}
