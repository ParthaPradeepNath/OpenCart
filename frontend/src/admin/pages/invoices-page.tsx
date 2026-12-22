import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { formatCents } from "@opencart/shared";

import {
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Receipt,
  Wallet,
} from "@/admin/components/common/icons";
import { StatusBadge } from "@/admin/components/ui/badge";
import { Button } from "@/admin/components/ui/button";
import { Card } from "@/admin/components/ui/card";
import { EmptyState } from "@/admin/components/ui/empty-state";
import { Input } from "@/admin/components/ui/input";
import { Skeleton } from "@/admin/components/ui/skeleton";
import { StatCard } from "@/admin/components/ui/stat-card";
import { useFinanceSummary, useInvoices } from "@/admin/features/finances/api";
import { formatDate, formatNumber } from "@/admin/utils/format";

const PAGE_SIZE = 12;

export function InvoicesPage() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const { data, isLoading } = useInvoices({
    page,
    pageSize: PAGE_SIZE,
    q: q || undefined,
    status,
  });
  const { data: summary } = useFinanceSummary();

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">
          Invoices
        </h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            label: "Open invoices",
            value: summary ? formatNumber(summary.invoices.open) : "—",
            icon: Receipt,
            tone: "primary" as const,
          },
          {
            label: "Paid invoices",
            value: summary ? formatNumber(summary.invoices.paid) : "—",
            icon: CircleCheck,
            tone: "success" as const,
          },
          {
            label: "Outstanding",
            value: summary ? formatCents(summary.invoices.outstanding) : "—",
            icon: Wallet,
            tone: "warning" as const,
          },
        ].map((tile) => (
          <StatCard
            key={tile.label}
            label={tile.label}
            value={tile.value}
            icon={tile.icon}
            tone={tile.tone}
          />
        ))}
      </div>

      <Card className="overflow-visible border-0 bg-transparent shadow-none">
        <div className="flex flex-wrap items-center gap-2 py-3">
          <Input
            value={q}
            onChange={(event) => {
              setQ(event.target.value);
              setPage(1);
            }}
            placeholder="Invoice or order number"
            className="h-9 max-w-[260px]"
            aria-label="Search invoices"
          />
          <div className="border-border bg-surface-muted/60 flex items-center rounded-[9px] border p-0.5">
            {["all", "paid", "open", "void"].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setStatus(value);
                  setPage(1);
                }}
                className={`h-7 rounded-[7px] px-2.5 text-[12px] font-medium capitalize transition-colors ${
                  status === value
                    ? "bg-surface text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.08)]"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {value}
              </button>
            ))}
          </div>
          <span className="text-subtle-foreground ml-auto text-[11.5px]">
            <span className="text-foreground tabular font-medium">
              {formatNumber(data?.total ?? 0)}
            </span>{" "}
            invoices
          </span>
        </div>

        <table className="flush-table w-full min-w-[780px] border-collapse text-left">
          <thead>
            <tr>
              {[
                "Invoice",
                "Order",
                "Customer",
                "Issued",
                "Total",
                "Status",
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
            {isLoading && !data ? (
              Array.from({ length: 6 }).map((_, index) => (
                <tr key={index} className="">
                  {Array.from({ length: 6 }).map((__, cell) => (
                    <td key={cell} className="px-4 py-3">
                      <Skeleton
                        className={`h-3 ${cell === 3 ? "w-16" : "w-24"}`}
                      />
                    </td>
                  ))}
                </tr>
              ))
            ) : (data?.items ?? []).length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8">
                  <EmptyState
                    icon={<Receipt className="size-5" />}
                    title="No invoices yet"
                    description="Invoices are issued when an order is paid."
                  />
                </td>
              </tr>
            ) : (
              (data?.items ?? []).map((invoice) => (
                <tr
                  key={invoice.id}
                  onClick={() => navigate(`/finances/invoices/${invoice.id}`)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter")
                      navigate(`/finances/invoices/${invoice.id}`);
                  }}
                  tabIndex={0}
                  role="link"
                  aria-label={`Open invoice ${invoice.invoiceNo}`}
                  className="focus-visible:bg-surface-hover cursor-pointer"
                >
                  <td className="text-primary px-4 py-3 text-[12.5px] font-semibold">
                    {invoice.invoiceNo}
                  </td>
                  <td className="text-muted-foreground tabular px-4 py-3 text-[12.5px]">
                    {invoice.orderNo ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-[12.5px] font-medium">
                      {invoice.customerName}
                    </p>
                    <p className="text-subtle-foreground text-[11px]">
                      {invoice.customerEmail}
                    </p>
                  </td>
                  <td className="text-muted-foreground tabular px-4 py-3 text-[12.5px]">
                    {formatDate(invoice.issuedAt, { year: undefined })}
                  </td>
                  <td className="tabular px-4 py-3 text-[12.5px] font-medium">
                    {formatCents(invoice.totalCents)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={invoice.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="flex items-center justify-between py-3">
          <p className="text-muted-foreground text-[11.5px]">
            Page{" "}
            <span className="text-foreground tabular font-medium">{page}</span>{" "}
            of{" "}
            <span className="text-foreground tabular font-medium">
              {data?.pageCount ?? 1}
            </span>
          </p>
          <div className="flex gap-1.5">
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
    </div>
  );
}
