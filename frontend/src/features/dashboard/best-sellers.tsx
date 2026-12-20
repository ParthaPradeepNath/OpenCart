import type { BestSeller } from "@opencart/shared";
import { formatCents } from "@opencart/shared";
import { useState } from "react";
import { ArrowDownUp } from "@/components/icons";
import { ProductThumb } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

type SortKey = "unitsSold" | "revenueCents" | "rating";

const COLUMNS: { key: SortKey | "name"; label: string; className?: string }[] = [
  { key: "name", label: "Name", className: "w-[42%]" },
  { key: "unitsSold", label: "Sold" },
  { key: "revenueCents", label: "Revenue" },
  { key: "rating", label: "Rating" },
];

export function BestSellers({ items, loading }: { items?: BestSeller[]; loading?: boolean }) {
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "unitsSold", dir: "desc" });

  const rows = [...(items ?? [])].sort((a, b) => {
    const factor = sort.dir === "asc" ? 1 : -1;
    return (a[sort.key] - b[sort.key]) * factor;
  });

  const toggle = (key: SortKey | "name") => {
    if (key === "name") return;
    setSort((current) => ({ key, dir: current.key === key && current.dir === "desc" ? "asc" : "desc" }));
  };

  return (
    <Card className="animate-rise overflow-hidden" style={{ animationDelay: "180ms" }}>
      <div className="flex items-center justify-between px-5 py-4">
        <div>
          <h3 className="text-[15px] font-semibold tracking-[-0.01em]">Best Selling Products</h3>
          <p className="mt-0.5 text-[11.5px] text-subtle-foreground">Ranked by units sold in the selected period</p>
        </div>
        <button
          type="button"
          onClick={() => setSort((current) => ({ ...current, dir: current.dir === "desc" ? "asc" : "desc" }))}
          className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-border px-2.5 text-[11.5px] font-medium text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground"
        >
          <ArrowDownUp className="size-3.5" />
          {sort.dir === "desc" ? "Top first" : "Low first"}
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-left">
          <thead>
            <tr className="border-y border-border bg-surface-muted/50">
              <th className="w-[92px] px-5 py-2 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-subtle-foreground">ID</th>
              {COLUMNS.map((column) => (
                <th
                  key={column.key}
                  className={cn(
                    "px-3 py-2 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-subtle-foreground",
                    column.key !== "name" && "text-right",
                    column.className,
                  )}
                >
                  {column.key === "name" ? (
                    column.label
                  ) : (
                    <button type="button" onClick={() => toggle(column.key)} className="inline-flex items-center gap-1 hover:text-foreground">
                      {column.label}
                      <ArrowDownUp className={cn("size-3", sort.key === column.key ? "text-primary" : "opacity-40")} />
                    </button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 5 }).map((_, index) => (
                  <tr key={index} className="border-b border-border last:border-0">
                    <td className="px-5 py-3">
                      <Skeleton className="h-3 w-14" />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <Skeleton className="size-8 rounded-[9px]" />
                        <Skeleton className="h-3 w-40" />
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <Skeleton className="ml-auto h-3 w-14" />
                    </td>
                    <td className="px-3 py-3">
                      <Skeleton className="ml-auto h-3 w-16" />
                    </td>
                    <td className="px-3 py-3">
                      <Skeleton className="ml-auto h-3 w-10" />
                    </td>
                  </tr>
                ))
              : rows.map((item) => (
                  <tr key={item.productId} className="group border-b border-border transition-colors last:border-0 hover:bg-surface-hover/60">
                    <td className="px-5 py-2.5 text-[12px] font-medium text-subtle-foreground tabular">#{item.sku.split("-").slice(0, 2).join("").slice(0, 5)}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <ProductThumb name={item.name} src={item.imageUrl} size={30} />
                        <span className="truncate text-[12.5px] font-medium">{item.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right text-[12.5px] text-muted-foreground tabular">{formatNumber(item.unitsSold)} sold</td>
                    <td className="px-3 py-2.5 text-right text-[12.5px] font-medium tabular">{formatCents(item.revenueCents)}</td>
                    <td className="px-3 py-2.5 text-right">
                      <span className="inline-flex items-center gap-1 text-[12.5px] font-medium tabular">
                        <span className="text-[#f5a623]">★</span>
                        {item.rating.toFixed(1)}
                      </span>
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
