import type { ProductStatus } from "@opencart/shared";
import { formatCents } from "@opencart/shared";
import { useEffect, useState } from "react";
import { MoreHorizontal, Plus, Search, ShoppingBag } from "@/components/icons";
import { ProductThumb } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { toast } from "notch-toast";
import { useArchiveProduct, useCategories, useProducts } from "./api";
import { ProductFormSheet } from "./product-form-sheet";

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
      toast.error(error instanceof Error ? error.message : "Couldn’t archive the product");
    }
  };

  const total = data?.total ?? 0;
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Products</h1>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">Catalog, pricing, stock and publication status.</p>
        </div>
        <Button variant="primary" size="sm" className="h-9 gap-1.5" onClick={openCreate}>
          <Plus className="size-4" />
          Add product
        </Button>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
          <div className="relative w-full max-w-[280px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, SKU or slug"
              className="h-9 pl-9"
              aria-label="Search products"
            />
          </div>

          <div className="flex items-center rounded-[9px] border border-border bg-surface-muted/60 p-0.5">
            {TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatus(tab.value)}
                className={cn(
                  "h-7 rounded-[7px] px-2.5 text-[12px] font-medium transition-colors",
                  status === tab.value ? "bg-surface text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.08)]" : "text-muted-foreground hover:text-foreground",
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
            className="h-9 rounded-[9px] border border-border-strong bg-surface px-2.5 text-[12.5px] text-foreground focus:border-primary/60 focus:outline-none"
          >
            <option value="">All categories</option>
            {(categories ?? []).map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

          <span className="ml-auto text-[11.5px] text-subtle-foreground">
            <span className="font-medium text-foreground tabular">{formatNumber(total)}</span> products
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-surface-muted/40">
                {["Product", "Category", "Price", "Stock", "Sold", "Status", ""].map((label, index) => (
                  <th
                    key={`${label}-${index}`}
                    className={cn(
                      "px-4 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-subtle-foreground",
                      (label === "Price" || label === "Sold") && "text-right",
                      label === "" && "w-10",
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
                  <td colSpan={7} className="px-4 py-10 text-center text-[13px] text-muted-foreground">
                    Couldn’t load products.{" "}
                    <button type="button" onClick={() => void refetch()} className="font-medium text-primary hover:underline">
                      Retry
                    </button>
                  </td>
                </tr>
              ) : isLoading && !data ? (
                Array.from({ length: 6 }).map((_, index) => (
                  <tr key={index} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Skeleton className="size-9 rounded-[10px]" />
                        <div className="space-y-1.5">
                          <Skeleton className="h-3 w-44" />
                          <Skeleton className="h-2.5 w-20" />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><Skeleton className="h-3 w-20" /></td>
                    <td className="px-4 py-3"><Skeleton className="ml-auto h-3 w-16" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-3 w-16" /></td>
                    <td className="px-4 py-3"><Skeleton className="ml-auto h-3 w-14" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-5 w-16 rounded-md" /></td>
                    <td />
                  </tr>
                ))
              ) : (data?.items ?? []).length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8">
                    <EmptyState
                      icon={<ShoppingBag className="size-5" />}
                      title={debounced || status !== "all" ? "No products match those filters" : "No products yet"}
                      description={
                        debounced || status !== "all"
                          ? "Try a different search term, status or category."
                          : "Add your first product to start selling. Drafts stay hidden until you publish."
                      }
                      action={
                        <Button variant="primary" size="sm" onClick={openCreate}>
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
                      className="group cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-surface-hover/60 focus-visible:bg-surface-hover"
                    >
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-3">
                          <ProductThumb name={product.name} src={product.imageUrl} size={36} />
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium">{product.name}</p>
                            <p className="text-[11px] text-subtle-foreground tabular">{product.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-[12.5px] text-muted-foreground">{product.categoryName ?? "—"}</td>
                      <td className="px-4 py-2.5 text-right text-[12.5px] font-medium tabular">{formatCents(product.priceCents)}</td>
                      <td className="px-4 py-2.5">
                        <span className={cn("text-[12.5px] tabular", outOfStock ? "font-medium text-danger" : "text-muted-foreground")}>
                          {outOfStock ? "Out of stock" : formatNumber(product.stock)}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right text-[12.5px] text-muted-foreground tabular">{formatNumber(product.unitsSold)}</td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={product.status} />
                      </td>
                      <td className="px-2 py-2.5" onClick={(event) => event.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="iconSm" aria-label={`Actions for ${product.name}`}>
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => openEdit(product.id)}>Edit product</DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() => void archive(product.id, product.name)}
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

        <div className="flex items-center justify-between border-t border-border px-4 py-3">
          <p className="text-[11.5px] text-muted-foreground">
            Showing <span className="font-medium text-foreground tabular">{from}–{to}</span> of{" "}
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

      <ProductFormSheet open={sheetOpen} onOpenChange={setSheetOpen} productId={editingId} />
    </div>
  );
}
