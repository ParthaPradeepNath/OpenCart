import type { CustomerSegment } from "@opencart/shared";
import { CUSTOMER_SEGMENT_LABEL, formatCents } from "@opencart/shared";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Search, Users } from "@/components/icons";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatDate, formatNumber } from "@/lib/format";
import { toast } from "notch-toast";
import { useCustomers } from "./api";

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
    const rows: (string | number)[][] = [["Name", "Email", "Segment", "Orders", "Spent (USD)", "Last order", "Tags", "Marketing consent"]];
    for (const customer of data.items) {
      rows.push([
        customer.name,
        customer.email,
        CUSTOMER_SEGMENT_LABEL[customer.segment],
        customer.orderCount,
        (customer.spentCents / 100).toFixed(2),
        customer.lastOrderAt ? new Date(customer.lastOrderAt).toISOString().slice(0, 10) : "",
        customer.tags.join(" "),
        customer.emailOptIn ? "yes" : "no",
      ]);
    }
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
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
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Customers</h1>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">Segments, spend and history for everyone who buys.</p>
        </div>
        <Button variant="secondary" size="sm" className="h-9 gap-1.5 bg-surface" onClick={exportCsv}>
          <Download className="size-4" />
          Export page
        </Button>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
          <div className="relative w-full max-w-[260px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or email"
              className="h-9 pl-9"
              aria-label="Search customers"
            />
          </div>
          <div className="flex items-center rounded-[9px] border border-border bg-surface-muted/60 p-0.5">
            {SEGMENTS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setSegment(tab.value)}
                className={cn(
                  "h-7 rounded-[7px] px-2.5 text-[12px] font-medium transition-colors",
                  segment === tab.value ? "bg-surface text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.08)]" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="ml-auto text-[11.5px] text-subtle-foreground">
            <span className="font-medium text-foreground tabular">{formatNumber(total)}</span> customers
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-surface-muted/40">
                {["Customer", "Segment", "Orders", "Spent", "Last order", "Tags"].map((label) => (
                  <th
                    key={label}
                    className={cn(
                      "px-4 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-subtle-foreground",
                      (label === "Orders" || label === "Spent") && "text-right",
                    )}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isError ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[13px] text-muted-foreground">
                    Couldn’t load customers.{" "}
                    <button type="button" onClick={() => void refetch()} className="font-medium text-primary hover:underline">
                      Retry
                    </button>
                  </td>
                </tr>
              ) : isLoading && !data ? (
                Array.from({ length: 8 }).map((_, index) => (
                  <tr key={index} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Skeleton className="size-8 rounded-full" />
                        <div className="space-y-1.5">
                          <Skeleton className="h-3 w-32" />
                          <Skeleton className="h-2.5 w-40" />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><Skeleton className="h-3 w-20" /></td>
                    <td className="px-4 py-3"><Skeleton className="ml-auto h-3 w-8" /></td>
                    <td className="px-4 py-3"><Skeleton className="ml-auto h-3 w-16" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-3 w-20" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-5 w-12 rounded-md" /></td>
                  </tr>
                ))
              ) : (data?.items ?? []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8">
                    <EmptyState
                      icon={<Users className="size-5" />}
                      title={debounced || segment ? "No customers match those filters" : "No customers yet"}
                      description={debounced || segment ? "Try a different name, email or segment." : "Customers appear here after their first order."}
                    />
                  </td>
                </tr>
              ) : (
                (data?.items ?? []).map((customer) => (
                  <tr
                    key={customer.id}
                    onClick={() => navigate(`/customers/${customer.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") navigate(`/customers/${customer.id}`);
                    }}
                    tabIndex={0}
                    role="link"
                    aria-label={`Open ${customer.name}`}
                    className="cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-surface-hover/60 focus-visible:bg-surface-hover"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={customer.name} size={32} />
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] font-medium">
                            {customer.name}
                            {customer.anonymisedAt ? <span className="ml-1.5 text-[10.5px] font-normal text-subtle-foreground">anonymised</span> : null}
                          </p>
                          <p className="truncate text-[11px] text-subtle-foreground">{customer.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-[12.5px] capitalize text-muted-foreground">{CUSTOMER_SEGMENT_LABEL[customer.segment]}</span>
                    </td>
                    <td className="px-4 py-3 text-right text-[12.5px] text-muted-foreground tabular">{customer.orderCount}</td>
                    <td className="px-4 py-3 text-right text-[12.5px] font-medium tabular">{formatCents(customer.spentCents)}</td>
                    <td className="px-4 py-3 text-[12.5px] text-muted-foreground tabular">
                      {customer.lastOrderAt ? formatDate(customer.lastOrderAt, { year: undefined }) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {customer.tags.length === 0 ? <span className="text-[11.5px] text-subtle-foreground">—</span> : null}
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

        <div className="flex items-center justify-between border-t border-border px-4 py-3">
          <p className="text-[11.5px] text-muted-foreground">
            Showing <span className="font-medium text-foreground tabular">{first}–{last}</span> of{" "}
            <span className="font-medium text-foreground tabular">{total}</span>
          </p>
          <div className="flex items-center gap-1.5">
            <Button variant="secondary" size="sm" className="h-8" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
              Previous
            </Button>
            <span className="px-1 text-[11.5px] text-muted-foreground tabular">
              {page} / {data?.pageCount ?? 1}
            </span>
            <Button variant="secondary" size="sm" className="h-8" disabled={page >= (data?.pageCount ?? 1)} onClick={() => setPage((value) => value + 1)}>
              Next
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
