import { useState } from "react";

import type { BestSeller } from "@opencart/shared";
import { formatCents } from "@opencart/shared";

import { ArrowDownUp } from "@/admin/components/common/icons";
import { ProductThumb } from "@/admin/components/ui/avatar";
import { Card } from "@/admin/components/ui/card";
import { Skeleton } from "@/admin/components/ui/skeleton";
import { formatNumber } from "@/admin/utils/format";
import { cn } from "@/utils/cn";

type SortKey = "unitsSold" | "revenueCents" | "rating";

const COLUMNS: { key: SortKey | "name"; label: string; className?: string }[] =
  [
    { key: "name", label: "Name", className: "w-[42%]" },
    { key: "unitsSold", label: "Sold" },
    { key: "revenueCents", label: "Revenue" },
    { key: "rating", label: "Rating" },
  ];

export function BestSellers({
  items,
  loading,
}: {
  items?: BestSeller[];
  loading?: boolean;
}) {
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "unitsSold",
    dir: "desc",
  });

  const rows = [...(items ?? [])].sort((a, b) => {
    const factor = sort.dir === "asc" ? 1 : -1;
    return (a[sort.key] - b[sort.key]) * factor;
  });

  const toggle = (key: SortKey | "name") => {
    if (key === "name") return;
    setSort((current) => ({
      key,
      dir: current.key === key && current.dir === "desc" ? "asc" : "desc",
    }));
  };

  return (
    <Card
      className="animate-rise flex flex-1 flex-col overflow-hidden"
      style={{ animationDelay: "180ms" }}
    >
      <div className="flex items-center justify-between px-5 py-4">
        <div>
          <h3 className="text-[15px] font-semibold tracking-[-0.01em]">
            Best Selling Products
          </h3>
        </div>
        <button
          type="button"
          onClick={() =>
            setSort((current) => ({
              ...current,
              dir: current.dir === "desc" ? "asc" : "desc",
            }))
          }
          className="border-border text-muted-foreground hover:bg-surface-hover hover:text-foreground inline-flex h-8 items-center gap-1.5 rounded-[8px] border px-2.5 text-[11.5px] font-medium transition-colors"
        >
          <ArrowDownUp className="size-3.5" />
          {sort.dir === "desc" ? "Top first" : "Low first"}
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="flush-table card-table w-full min-w-[560px] border-collapse text-left">
          <thead>
            <tr>
              <th className="text-subtle-foreground w-[92px] px-5 py-2 text-[10.5px] font-semibold tracking-[0.06em] uppercase">
                ID
              </th>
              {COLUMNS.map((column) => (
                <th
                  key={column.key}
                  className={cn(
                    "text-subtle-foreground py-2 text-[10.5px] font-semibold tracking-[0.06em] uppercase",
                    column.key === "rating" ? "pr-5 pl-3" : "px-3",
                    column.className
                  )}
                >
                  {column.key === "name" ? (
                    column.label
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggle(column.key)}
                      className="hover:text-foreground inline-flex items-center gap-1"
                    >
                      {column.label}
                      <ArrowDownUp
                        className={cn(
                          "size-3",
                          sort.key === column.key
                            ? "text-primary"
                            : "opacity-40"
                        )}
                      />
                    </button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 5 }).map((_, index) => (
                  <tr key={index}>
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
                      <Skeleton className="h-3 w-14" />
                    </td>
                    <td className="px-3 py-3">
                      <Skeleton className="h-3 w-16" />
                    </td>
                    <td className="py-3 pr-5 pl-3">
                      <Skeleton className="h-3 w-10" />
                    </td>
                  </tr>
                ))
              : rows.map((item) => (
                  <tr key={item.productId} className="group transition-colors">
                    <td className="text-subtle-foreground tabular px-5 py-2.5 text-[12px] font-medium">{`#${item.sku.replace(/\D/g, "").slice(0, 5)}`}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <ProductThumb
                          name={item.name}
                          src={item.imageUrl}
                          srcSet={item.imageSrcSet}
                          size={30}
                        />
                        <span className="truncate text-[12.5px] font-medium">
                          {item.name}
                        </span>
                      </div>
                    </td>
                    <td className="text-muted-foreground tabular px-3 py-2.5 text-[12.5px]">
                      {formatNumber(item.unitsSold)} sold
                    </td>
                    <td className="tabular px-3 py-2.5 text-[12.5px] font-medium">
                      {formatCents(item.revenueCents)}
                    </td>
                    <td className="py-2.5 pr-5 pl-3">
                      <span className="tabular inline-flex items-center gap-1 text-[12.5px] font-medium">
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
