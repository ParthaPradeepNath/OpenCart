import { useEffect, useState } from "react";

import type { ProductStatus } from "@opencart/shared";
import { formatCents } from "@opencart/shared";

import {
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Plus,
  Search,
  ShoppingBag,
} from "@/admin/components/common/icons";
import { ProductThumb } from "@/admin/components/ui/avatar";
import { StatusBadge } from "@/admin/components/ui/badge";
import { Button } from "@/admin/components/ui/button";
import { Card } from "@/admin/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/admin/components/ui/dropdown";
import { EmptyState } from "@/admin/components/ui/empty-state";
import { Input } from "@/admin/components/ui/input";
import { Skeleton } from "@/admin/components/ui/skeleton";
import {
  useArchiveProduct,
  useCategories,
  useProducts,
} from "@/admin/features/products/api";
import { ProductFormSheet } from "@/admin/features/products/components/product-form-sheet";
import { formatNumber } from "@/admin/utils/format";
import { toast } from "@/lib/toast";
import { cn } from "@/utils/cn";

const TABS: { value: "all" | ProductStatus; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "draft", label: "Draft" },
  { value: "archived", label: "Archived" },
];

const PAGE_SIZE = 10;

export function ProductsPage() {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState<"all" | ProductStatus>("all");
  const [categoryId, setCategoryId] = useState("");
  const [page, setPage] = useState(1);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => setPage(1), [debounced, status, categoryId]);

  const { data: categories } = useCategories();
  const { data, isLoading, isError, refetch } = useProducts({
    page,
    pageSize: PAGE_SIZE,
    q: debounced || undefined,
    status: status === "all" ? undefined : status,
    categoryId: categoryId || undefined,
  });
  const archiveProduct = useArchiveProduct();

  const openCreate = () => {
    setEditingId(null);
    setSheetOpen(true);
  };

  const openEdit = (id: string) => {
    setEditingId(id);
    setSheetOpen(true);
  };

  const archive = async (id: string, name: string) => {
    try {
      await archiveProduct.mutateAsync(id);
      toast.success(`${name} archived`, { duration: 3000 });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn’t archive the product"
      );
    }
  };

  const total = data?.total ?? 0;
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">
            Products
          </h1>
        </div>
        <Button
          variant="primary"
          size="sm"
          className="h-9 gap-1.5"
          onClick={openCreate}
        >
          <Plus className="size-4" />
          Add product
        </Button>
      </div>

      <Card className="overflow-visible border-0 bg-transparent shadow-none">
        <div className="flex flex-wrap items-center gap-2 py-3">
          <div className="relative w-full max-w-[280px]">
            <Search className="text-subtle-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, SKU or slug"
              className="h-9 pl-9"
              aria-label="Search products"
            />
          </div>

          <div className="border-border bg-surface-muted/60 flex items-center rounded-[9px] border p-0.5">
            {TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatus(tab.value)}
                className={cn(
                  "h-7 rounded-[7px] px-2.5 text-[12px] font-medium transition-colors",
                  status === tab.value
                    ? "bg-surface text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.08)]"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            aria-label="Filter by category"
            className="border-border-strong bg-surface text-foreground focus:border-primary/60 h-9 rounded-[9px] border pr-8 pl-2.5 text-[12.5px] focus:outline-none"
          >
            <option value="">All categories</option>
            {(categories ?? []).map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

          <span className="text-subtle-foreground ml-auto text-[11.5px]">
            <span className="text-foreground tabular font-medium">
              {formatNumber(total)}
            </span>{" "}
            products
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="flush-table w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr>
                {[
                  "Product",
                  "Category",
                  "Price",
                  "Stock",
                  "Sold",
                  "Status",
                  "",
                ].map((label, index) => (
                  <th
                    key={`${label}-${index}`}
                    className={cn(
                      "text-subtle-foreground px-4 py-2.5 text-[10.5px] font-semibold tracking-[0.06em] uppercase",
                      label === "" && "w-10"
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
                  <td
                    colSpan={7}
                    className="text-muted-foreground px-4 py-10 text-center text-[13px]"
                  >
                    Couldn’t load products.{" "}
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
                Array.from({ length: 6 }).map((_, index) => (
                  <tr key={index} className="">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Skeleton className="size-9 rounded-[10px]" />
                        <div className="space-y-1.5">
                          <Skeleton className="h-3 w-44" />
                          <Skeleton className="h-2.5 w-20" />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-3 w-20" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-3 w-16" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-3 w-16" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-3 w-14" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-5 w-16 rounded-[12px]" />
                    </td>
                    <td />
                  </tr>
                ))
              ) : (data?.items ?? []).length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8">
                    <EmptyState
                      icon={<ShoppingBag className="size-5" />}
                      title={
                        debounced || status !== "all"
                          ? "No products match those filters"
                          : "No products yet"
                      }
                      description={
                        debounced || status !== "all"
                          ? "Try a different search term, status or category."
                          : "Add your first product to start selling. Drafts stay hidden until you publish."
                      }
                      action={
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={openCreate}
                        >
                          <Plus className="size-4" /> Add product
                        </Button>
                      }
                    />
                  </td>
                </tr>
              ) : (
                (data?.items ?? []).map((product) => {
                  const outOfStock = product.stock === 0;
                  return (
                    <tr
                      key={product.id}
                      onClick={() => openEdit(product.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") openEdit(product.id);
                      }}
                      tabIndex={0}
                      role="link"
                      aria-label={`Edit ${product.name}`}
                      className="group focus-visible:bg-surface-hover cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-3">
                          <ProductThumb
                            name={product.name}
                            src={product.imageUrl}
                            srcSet={product.imageSrcSet}
                            size={36}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium">
                              {product.name}
                            </p>
                            <p className="text-subtle-foreground tabular text-[11px]">
                              {product.sku}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="text-muted-foreground px-4 py-2.5 text-[12.5px]">
                        {product.categoryName ?? "—"}
                      </td>
                      <td className="tabular px-4 py-2.5 text-[12.5px] font-medium">
                        {formatCents(product.priceCents)}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={cn(
                            "tabular text-[12.5px]",
                            outOfStock
                              ? "text-danger font-medium"
                              : "text-muted-foreground"
                          )}
                        >
                          {outOfStock
                            ? "Out of stock"
                            : formatNumber(product.stock)}
                        </span>
                      </td>
                      <td className="text-muted-foreground tabular px-4 py-2.5 text-[12.5px]">
                        {formatNumber(product.unitsSold)}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={product.status} />
                      </td>
                      <td
                        className="px-2 py-2.5"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="iconSm"
                              aria-label={`Actions for ${product.name}`}
                            >
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onSelect={() => openEdit(product.id)}
                            >
                              Edit product
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() =>
                                void archive(product.id, product.name)
                              }
                              disabled={product.status === "archived"}
                            >
                              Archive
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between py-3">
          <p className="text-muted-foreground text-[11.5px]">
            Showing{" "}
            <span className="text-foreground tabular font-medium">
              {from}–{to}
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

      <ProductFormSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        productId={editingId}
      />
    </div>
  );
}
