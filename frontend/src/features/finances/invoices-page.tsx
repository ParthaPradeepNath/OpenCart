import { formatCents } from "@opencart/shared";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Receipt } from "@/components/icons";
import { StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { formatDate, formatNumber } from "@/lib/format";
import { useFinanceSummary, useInvoices } from "./api";

const PAGE_SIZE = 12;

export function InvoicesPage() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const { data, isLoading } = useInvoices({ page, pageSize: PAGE_SIZE, q: q || undefined, status });
  const { data: summary } = useFinanceSummary();

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Invoices</h1>
        <p className="mt-0.5 text-[12.5px] text-muted-foreground">Every invoice, its status and total. Open one to view or print it.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Open invoices", value: summary ? formatNumber(summary.invoices.open) : "—" },
          { label: "Paid invoices", value: summary ? formatNumber(summary.invoices.paid) : "—" },
          { label: "Outstanding", value: summary ? formatCents(summary.invoices.outstanding) : "—" },
        ].map((tile) => (
          <Card key={tile.label} className="p-4">
            <p className="text-[11.5px] font-medium text-muted-foreground">{tile.label}</p>
            <p className="mt-1.5 text-[19px] font-semibold tracking-[-0.02em] tabular">{tile.value}</p>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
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
          <div className="flex items-center rounded-[9px] border border-border bg-surface-muted/60 p-0.5">
            {["all", "paid", "open", "void"].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setStatus(value);
                  setPage(1);
                }}
                className={`h-7 rounded-[7px] px-2.5 text-[12px] font-medium capitalize transition-colors ${
                  status === value ? "bg-surface text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.08)]" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {value}
              </button>
            ))}
          </div>
          <span className="ml-auto text-[11.5px] text-subtle-foreground">
            <span className="font-medium text-foreground tabular">{formatNumber(data?.total ?? 0)}</span> invoices
          </span>
        </div>

        <table className="w-full min-w-[780px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-surface-muted/40">
              {["Invoice", "Order", "Customer", "Issued", "Total", "Status"].map((label) => (
                <th key={label} className={`px-4 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-subtle-foreground ${label === "Total" ? "text-right" : ""}`}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading && !data ? (
              Array.from({ length: 6 }).map((_, index) => (
                <tr key={index} className="border-b border-border last:border-0">
                  {Array.from({ length: 6 }).map((__, cell) => (
                    <td key={cell} className="px-4 py-3">
                      <Skeleton className={`h-3 ${cell === 3 ? "w-16" : "w-24"}`} />
                    </td>
                  ))}
                </tr>
              ))
            ) : (data?.items ?? []).length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8">
                  <EmptyState icon={<Receipt className="size-5" />} title="No invoices yet" description="Invoices are issued when an order is paid." />
                </td>
              </tr>
            ) : (
              (data?.items ?? []).map((invoice) => (
                <tr
                  key={invoice.id}
                  onClick={() => navigate(`/finances/invoices/${invoice.id}`)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") navigate(`/finances/invoices/${invoice.id}`);
                  }}
                  tabIndex={0}
                  role="link"
                  aria-label={`Open invoice ${invoice.invoiceNo}`}
                  className="cursor-pointer border-b border-border last:border-0 hover:bg-surface-hover/60 focus-visible:bg-surface-hover"
                >
                  <td className="px-4 py-3 text-[12.5px] font-semibold text-primary">{invoice.invoiceNo}</td>
                  <td className="px-4 py-3 text-[12.5px] text-muted-foreground tabular">{invoice.orderNo ?? "—"}</td>
                  <td className="px-4 py-3">
                    <p className="text-[12.5px] font-medium">{invoice.customerName}</p>
                    <p className="text-[11px] text-subtle-foreground">{invoice.customerEmail}</p>
                  </td>
                  <td className="px-4 py-3 text-[12.5px] text-muted-foreground tabular">{formatDate(invoice.issuedAt, { year: undefined })}</td>
                  <td className="px-4 py-3 text-right text-[12.5px] font-medium tabular">{formatCents(invoice.totalCents)}</td>
                  <td className="px-4 py-3"><StatusBadge status={invoice.status} /></td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="flex items-center justify-between border-t border-border px-4 py-3">
          <p className="text-[11.5px] text-muted-foreground">
            Page <span className="font-medium text-foreground tabular">{page}</span> of{" "}
            <span className="font-medium text-foreground tabular">{data?.pageCount ?? 1}</span>
          </p>
          <div className="flex gap-1.5">
            <Button variant="secondary" size="sm" className="h-8" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
              Previous
            </Button>
            <Button variant="secondary" size="sm" className="h-8" disabled={page >= (data?.pageCount ?? 1)} onClick={() => setPage((value) => value + 1)}>
              Next
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
