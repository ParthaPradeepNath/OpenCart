import type { OrderStatus } from "@opencart/shared";
import { formatCents, ORDER_STATUS_LABEL, ORDER_STATUSES } from "@opencart/shared";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Inbox, Search } from "@/components/icons";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatDate, formatNumber } from "@/lib/format";
import { toast } from "notch-toast";
import { useOrders } from "./api";

const PAGE_SIZE = 15;

const CHANNELS = [
  { value: "online_store", label: "Online store" },
  { value: "marketplace", label: "Marketplace" },
  { value: "instagram", label: "Instagram" },
  { value: "manual", label: "Manual" },
];

const PAYMENTS = [
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "refunded", label: "Refunded" },
  { value: "partially_refunded", label: "Partially refunded" },
  { value: "failed", label: "Failed" },
];

const channelLabel = (value: string) => CHANNELS.find((channel) => channel.value === value)?.label ?? value;

export function OrdersPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState<"" | OrderStatus>("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [channel, setChannel] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => setPage(1), [debounced, status, paymentStatus, channel, from, to]);

  const { data, isLoading, isError, refetch } = useOrders({
    page,
    pageSize: PAGE_SIZE,
    q: debounced || undefined,
    status: status || undefined,
    paymentStatus: paymentStatus || undefined,
    channel: channel || undefined,
    from: from || undefined,
    to: to || undefined,
  });

  const hasFilters = Boolean(debounced || status || paymentStatus || channel || from || to);

  const totals = useMemo(() => {
    const items = data?.items ?? [];
    const revenue = items.reduce((sum, order) => sum + order.totalCents, 0);
    return { revenue, count: items.length };
  }, [data]);

  const exportCsv = () => {
    if (!data?.items.length) {
      toast.error("Nothing to export on this page");
      return;
    }
    const rows: (string | number)[][] = [["Order", "Date", "Customer", "Email", "Items", "Total (USD)", "Payment", "Fulfilment", "Channel"]];
    for (const order of data.items) {
      rows.push([
        order.orderNo,
        new Date(order.createdAt).toISOString().slice(0, 10),
        order.customerName,
        order.customerEmail,
        order.itemCount,
        (order.totalCents / 100).toFixed(2),
        order.paymentStatus,
        order.status,
        channelLabel(order.channel),
      ]);
    }
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${data.items.length} orders`);
  };

  const total = data?.total ?? 0;
  const first = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Orders</h1>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">Every order, its payment state and where it is in fulfilment.</p>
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
              placeholder="Order no. or email"
              className="h-9 pl-9"
              aria-label="Search orders"
            />
          </div>

          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as typeof status)}
            aria-label="Filter by fulfilment status"
            className="h-9 rounded-[9px] border border-border-strong bg-surface px-2.5 text-[12.5px] focus:border-primary/60 focus:outline-none"
          >
            <option value="">Any status</option>
            {ORDER_STATUSES.map((value) => (
              <option key={value} value={value}>
                {ORDER_STATUS_LABEL[value]}
              </option>
            ))}
          </select>

          <select
            value={paymentStatus}
            onChange={(event) => setPaymentStatus(event.target.value)}
            aria-label="Filter by payment status"
            className="h-9 rounded-[9px] border border-border-strong bg-surface px-2.5 text-[12.5px] focus:border-primary/60 focus:outline-none"
          >
            <option value="">Any payment</option>
            {PAYMENTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            value={channel}
            onChange={(event) => setChannel(event.target.value)}
            aria-label="Filter by channel"
            className="h-9 rounded-[9px] border border-border-strong bg-surface px-2.5 text-[12.5px] focus:border-primary/60 focus:outline-none"
          >
            <option value="">All channels</option>
            {CHANNELS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5">
            <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="h-9 w-[142px]" aria-label="From date" />
            <span className="text-[11.5px] text-subtle-foreground">to</span>
            <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="h-9 w-[142px]" aria-label="To date" />
          </div>

          {hasFilters ? (
            <Button
              variant="ghost"
              size="sm"
              className="h-9"
              onClick={() => {
                setSearch("");
                setStatus("");
                setPaymentStatus("");
                setChannel("");
                setFrom("");
                setTo("");
              }}
            >
              Clear
            </Button>
          ) : null}

          <span className="ml-auto text-[11.5px] text-subtle-foreground">
            <span className="font-medium text-foreground tabular">{formatNumber(total)}</span> orders ·{" "}
            <span className="font-medium text-foreground tabular">{formatCents(totals.revenue)}</span> on this page
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-surface-muted/40">
                {["Order", "Date", "Customer", "Items", "Total", "Payment", "Fulfilment", "Channel"].map((label) => (
                  <th
                    key={label}
                    className={cn(
                      "px-4 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-subtle-foreground",
                      (label === "Items" || label === "Total") && "text-right",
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
                  <td colSpan={8} className="px-4 py-10 text-center text-[13px] text-muted-foreground">
                    Couldn’t load orders.{" "}
                    <button type="button" onClick={() => void refetch()} className="font-medium text-primary hover:underline">
                      Retry
                    </button>
                  </td>
                </tr>
              ) : isLoading && !data ? (
                Array.from({ length: 8 }).map((_, index) => (
                  <tr key={index} className="border-b border-border last:border-0">
                    <td className="px-4 py-3"><Skeleton className="h-3 w-16" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-3 w-20" /></td>
                    <td className="px-4 py-3">
                      <div className="space-y-1.5">
                        <Skeleton className="h-3 w-32" />
                        <Skeleton className="h-2.5 w-40" />
                      </div>
                    </td>
                    <td className="px-4 py-3"><Skeleton className="ml-auto h-3 w-8" /></td>
                    <td className="px-4 py-3"><Skeleton className="ml-auto h-3 w-16" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-5 w-16 rounded-md" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-5 w-20 rounded-md" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-3 w-20" /></td>
                  </tr>
                ))
              ) : (data?.items ?? []).length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8">
                    <EmptyState
                      icon={<Inbox className="size-5" />}
                      title={hasFilters ? "No orders match those filters" : "No orders yet"}
                      description={hasFilters ? "Widen the date range or clear a filter." : "Orders from the storefront and manual channels land here."}
                    />
                  </td>
                </tr>
              ) : (
                (data?.items ?? []).map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => navigate(`/orders/${order.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") navigate(`/orders/${order.id}`);
                    }}
                    tabIndex={0}
                    role="link"
                    aria-label={`Open order ${order.orderNo}`}
                    className="cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-surface-hover/60 focus-visible:bg-surface-hover"
                  >
                    <td className="px-4 py-3 text-[12.5px] font-semibold text-primary tabular">{order.orderNo}</td>
                    <td className="px-4 py-3 text-[12.5px] text-muted-foreground tabular">{formatDate(order.createdAt, { year: undefined })}</td>
                    <td className="px-4 py-3">
                      <p className="text-[12.5px] font-medium">{order.customerName}</p>
                      <p className="text-[11px] text-subtle-foreground">{order.customerEmail}</p>
                    </td>
                    <td className="px-4 py-3 text-right text-[12.5px] text-muted-foreground tabular">{order.itemCount}</td>
                    <td className="px-4 py-3 text-right text-[12.5px] font-medium tabular">{formatCents(order.totalCents)}</td>
                    <td className="px-4 py-3"><StatusBadge status={order.paymentStatus} /></td>
                    <td className="px-4 py-3"><StatusBadge status={order.status} label={ORDER_STATUS_LABEL[order.status as OrderStatus]} /></td>
                    <td className="px-4 py-3 text-[12.5px] text-muted-foreground">{channelLabel(order.channel)}</td>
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
