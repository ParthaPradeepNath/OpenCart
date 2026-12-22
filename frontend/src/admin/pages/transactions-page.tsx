import { useState } from "react";

import { formatCents } from "@opencart/shared";

import {
  BadgePercent,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Wallet,
} from "@/admin/components/common/icons";
import { StatusBadge } from "@/admin/components/ui/badge";
import { Button } from "@/admin/components/ui/button";
import { Card } from "@/admin/components/ui/card";
import { DatePicker } from "@/admin/components/ui/date-picker";
import { EmptyState } from "@/admin/components/ui/empty-state";
import { Input } from "@/admin/components/ui/input";
import { Skeleton } from "@/admin/components/ui/skeleton";
import { StatCard } from "@/admin/components/ui/stat-card";
import { useTransactions } from "@/admin/features/finances/api";
import { formatDate, formatNumber } from "@/admin/utils/format";

const PAGE_SIZE = 15;

export function TransactionsPage() {
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const { data, isLoading } = useTransactions({
    page,
    pageSize: PAGE_SIZE,
    q: q || undefined,
    from: from || undefined,
    to: to || undefined,
  });
  const totals = data?.totals ?? { gross: 0, fees: 0, net: 0 };

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">
          Transactions
        </h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            label: "Gross",
            value: formatCents(totals.gross),
            icon: CreditCard,
            tone: "primary" as const,
          },
          {
            label: "Fees",
            value: formatCents(totals.fees),
            icon: BadgePercent,
            tone: "violet" as const,
          },
          {
            label: "Net",
            value: formatCents(totals.net),
            icon: Wallet,
            tone: "success" as const,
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
            placeholder="Order or provider reference"
            className="h-9 max-w-[260px]"
            aria-label="Search transactions"
          />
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
          <span className="text-subtle-foreground ml-auto text-[11.5px]">
            <span className="text-foreground tabular font-medium">
              {formatNumber(data?.total ?? 0)}
            </span>{" "}
            payments
          </span>
        </div>

        <table className="flush-table w-full min-w-[860px] border-collapse text-left">
          <thead>
            <tr>
              {[
                "Date",
                "Order",
                "Provider ref",
                "Gross",
                "Fee",
                "Net",
                "State",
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
              Array.from({ length: 8 }).map((_, index) => (
                <tr key={index} className="">
                  {Array.from({ length: 7 }).map((__, cell) => (
                    <td key={cell} className="px-4 py-3">
                      <Skeleton
                        className={`h-3 ${cell >= 3 && cell <= 5 ? "w-16" : "w-24"}`}
                      />
                    </td>
                  ))}
                </tr>
              ))
            ) : (data?.items ?? []).length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8">
                  <EmptyState
                    icon={<CreditCard className="size-5" />}
                    title="No payments in this window"
                    description="Try a wider date range or clear the search."
                  />
                </td>
              </tr>
            ) : (
              (data?.items ?? []).map((transaction) => (
                <tr key={transaction.id} className="">
                  <td className="text-muted-foreground tabular px-4 py-3 text-[12.5px]">
                    {formatDate(transaction.createdAt, { year: undefined })}
                  </td>
                  <td className="tabular px-4 py-3 text-[12.5px] font-medium">
                    {transaction.orderNo ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-subtle-foreground text-[11px] tracking-[0.06em] uppercase">
                      {transaction.provider}
                    </p>
                    <p className="text-muted-foreground tabular text-[12px]">
                      {transaction.providerRef}
                    </p>
                  </td>
                  <td className="tabular px-4 py-3 text-[12.5px]">
                    {formatCents(transaction.amountCents)}
                  </td>
                  <td className="text-muted-foreground tabular px-4 py-3 text-[12.5px]">
                    −{formatCents(transaction.feeCents)}
                  </td>
                  <td className="tabular px-4 py-3 text-[12.5px] font-medium">
                    {formatCents(transaction.netCents)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={transaction.status} />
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
