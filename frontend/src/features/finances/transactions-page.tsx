import { formatCents } from "@opencart/shared";
import { useState } from "react";
import { CreditCard } from "@/components/icons";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatNumber } from "@/lib/format";
import { useTransactions } from "./api";

const PAGE_SIZE = 15;

export function TransactionsPage() {
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const { data, isLoading } = useTransactions({ page, pageSize: PAGE_SIZE, q: q || undefined, from: from || undefined, to: to || undefined });
  const totals = data?.totals ?? { gross: 0, fees: 0, net: 0 };

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Transactions</h1>
        <p className="mt-0.5 text-[12.5px] text-muted-foreground">The payment log: provider references, fees and net settlement.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Gross", value: formatCents(totals.gross) },
          { label: "Fees", value: formatCents(totals.fees) },
          { label: "Net", value: formatCents(totals.net) },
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
            placeholder="Order or provider reference"
            className="h-9 max-w-[260px]"
            aria-label="Search transactions"
          />
          <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="h-9 w-[142px]" aria-label="From date" />
          <span className="text-[11.5px] text-subtle-foreground">to</span>
          <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="h-9 w-[142px]" aria-label="To date" />
          <span className="ml-auto text-[11.5px] text-subtle-foreground">
            <span className="font-medium text-foreground tabular">{formatNumber(data?.total ?? 0)}</span> payments
          </span>
        </div>

        <table className="w-full min-w-[860px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-surface-muted/40">
              {["Date", "Order", "Provider ref", "Gross", "Fee", "Net", "State"].map((label) => (
                <th
                  key={label}
                  className={`px-4 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-subtle-foreground ${
                    ["Gross", "Fee", "Net"].includes(label) ? "text-right" : ""
                  }`}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading && !data ? (
              Array.from({ length: 8 }).map((_, index) => (
                <tr key={index} className="border-b border-border last:border-0">
                  {Array.from({ length: 7 }).map((__, cell) => (
                    <td key={cell} className="px-4 py-3">
                      <Skeleton className={`h-3 ${cell >= 3 && cell <= 5 ? "ml-auto w-16" : "w-24"}`} />
                    </td>
                  ))}
                </tr>
              ))
            ) : (data?.items ?? []).length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8">
                  <EmptyState icon={<CreditCard className="size-5" />} title="No payments in this window" description="Try a wider date range or clear the search." />
                </td>
              </tr>
            ) : (
              (data?.items ?? []).map((transaction) => (
                <tr key={transaction.id} className="border-b border-border last:border-0 hover:bg-surface-hover/60">
                  <td className="px-4 py-3 text-[12.5px] text-muted-foreground tabular">{formatDate(transaction.createdAt, { year: undefined })}</td>
                  <td className="px-4 py-3 text-[12.5px] font-medium tabular">{transaction.orderNo ?? "—"}</td>
                  <td className="px-4 py-3">
                    <p className="text-[11px] uppercase tracking-[0.06em] text-subtle-foreground">{transaction.provider}</p>
                    <p className="text-[12px] text-muted-foreground tabular">{transaction.providerRef}</p>
                  </td>
                  <td className="px-4 py-3 text-right text-[12.5px] tabular">{formatCents(transaction.amountCents)}</td>
                  <td className="px-4 py-3 text-right text-[12.5px] text-muted-foreground tabular">−{formatCents(transaction.feeCents)}</td>
                  <td className="px-4 py-3 text-right text-[12.5px] font-medium tabular">{formatCents(transaction.netCents)}</td>
                  <td className="px-4 py-3"><StatusBadge status={transaction.status} /></td>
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
