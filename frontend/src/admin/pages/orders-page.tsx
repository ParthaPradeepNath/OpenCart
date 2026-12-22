import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import type { OrderStatus } from "@opencart/shared";
import {
  formatCents,
  ORDER_STATUS_LABEL,
  ORDER_STATUSES,
} from "@opencart/shared";
import { toast } from "@/lib/toast";

import {
  ChevronLeft,
  ChevronRight,
  Download,
  Inbox,
  Search,
} from "@/admin/components/common/icons";
import { StatusBadge } from "@/admin/components/ui/badge";
import { Button } from "@/admin/components/ui/button";
import { Card } from "@/admin/components/ui/card";
import { DatePicker } from "@/admin/components/ui/date-picker";
import { EmptyState } from "@/admin/components/ui/empty-state";
import { Input } from "@/admin/components/ui/input";
import { Skeleton } from "@/admin/components/ui/skeleton";
import { useOrders } from "@/admin/features/orders/api";
import { formatDate } from "@/admin/utils/format";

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

const channelLabel = (value: string) =>
  CHANNELS.find((channel) => channel.value === value)?.label ?? value;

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

  useEffect(
    () => setPage(1),
    [debounced, status, paymentStatus, channel, from, to]
  );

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

  const hasFilters = Boolean(
    debounced || status || paymentStatus || channel || from || to
  );

  const exportCsv = () => {
    if (!data?.items.length) {
      toast.error("Nothing to export on this page");
      return;
    }
    const rows: (string | number)[][] = [
      [
        "Order",
        "Date",
        "Customer",
        "Email",
        "Items",
        "Total (INR)",
        "Payment",
        "Fulfilment",
        "Channel",
      ],
    ];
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
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">
            Orders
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
              placeholder="Order no. or email"
              className="h-9 pl-9"
              aria-label="Search orders"
            />
          </div>

          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as typeof status)}
            aria-label="Filter by fulfilment status"
            className="border-border-strong bg-surface focus:border-primary/60 h-9 rounded-[9px] border pr-8 pl-2.5 text-[12.5px] focus:outline-none"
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
            className="border-border-strong bg-surface focus:border-primary/60 h-9 rounded-[9px] border pr-8 pl-2.5 text-[12.5px] focus:outline-none"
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
            className="border-border-strong bg-surface focus:border-primary/60 h-9 rounded-[9px] border pr-8 pl-2.5 text-[12.5px] focus:outline-none"
          >
            <option value="">All channels</option>
            {CHANNELS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5">
            <DatePicker
              value={from}
              onChange={setFrom}
              placeholder="From"
              className="h-9 w-[142px] px-2.5 text-[12.5px]"
              aria-label="From date"
              clearable
            />
            <span className="text-subtle-foreground text-[11.5px]">to</span>
            <DatePicker
              value={to}
              onChange={setTo}
              placeholder="To"
              className="h-9 w-[142px] px-2.5 text-[12.5px]"
              aria-label="To date"
              clearable
            />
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
        </div>

        <div className="overflow-x-auto">
          <table className="flush-table w-full min-w-[900px] border-collapse text-left">
            <thead>
              <tr>
                {[
                  "Order",
                  "Date",
                  "Customer",
                  "Items",
                  "Total",
                  "Payment",
                  "Fulfilment",
                  "Channel",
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
                    colSpan={8}
                    className="text-muted-foreground px-4 py-10 text-center text-[13px]"
                  >
                    Couldn’t load orders.{" "}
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
                      <Skeleton className="h-3 w-16" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-3 w-20" />
                    </td>
                    <td className="px-4 py-3">
                      <div className="space-y-1.5">
                        <Skeleton className="h-3 w-32" />
                        <Skeleton className="h-2.5 w-40" />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-3 w-8" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-3 w-16" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-5 w-16 rounded-[12px]" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-5 w-20 rounded-[12px]" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-3 w-20" />
                    </td>
                  </tr>
                ))
              ) : (data?.items ?? []).length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8">
                    <EmptyState
                      icon={<Inbox className="size-5" />}
                      title={
                        hasFilters
                          ? "No orders match those filters"
                          : "No orders yet"
                      }
                      description={
                        hasFilters
                          ? "Widen the date range or clear a filter."
                          : "Orders from the storefront and manual channels land here."
                      }
                    />
                  </td>
                </tr>
              ) : (
                (data?.items ?? []).map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => navigate(`/orders/${order.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter")
                        navigate(`/orders/${order.id}`);
                    }}
                    tabIndex={0}
                    role="link"
                    aria-label={`Open order ${order.orderNo}`}
                    className="focus-visible:bg-surface-hover cursor-pointer transition-colors"
                  >
                    <td className="text-primary tabular px-4 py-3 text-[12.5px] font-semibold">
                      {order.orderNo}
                    </td>
                    <td className="text-muted-foreground tabular px-4 py-3 text-[12.5px]">
                      {formatDate(order.createdAt, { year: undefined })}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-[12.5px] font-medium">
                        {order.customerName}
                      </p>
                      <p className="text-subtle-foreground text-[11px]">
                        {order.customerEmail}
                      </p>
                    </td>
                    <td className="text-muted-foreground tabular px-4 py-3 text-[12.5px]">
                      {order.itemCount}
                    </td>
                    <td className="tabular px-4 py-3 text-[12.5px] font-medium">
                      {formatCents(order.totalCents)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={order.paymentStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        status={order.status}
                        label={ORDER_STATUS_LABEL[order.status as OrderStatus]}
                      />
                    </td>
                    <td className="text-muted-foreground px-4 py-3 text-[12.5px]">
                      {channelLabel(order.channel)}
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
