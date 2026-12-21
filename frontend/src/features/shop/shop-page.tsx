import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import type { StoreCatalog } from "@opencart/shared";
import { Search } from "@/components/icons";
import { ProductCard } from "@/components/product-card";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";

const SORTS = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price · low to high" },
  { value: "price-desc", label: "Price · high to low" },
  { value: "rating", label: "Top rated" },
];

export function ShopPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const sort = params.get("sort") ?? "featured";

  const { data, isLoading } = useQuery({
    queryKey: ["store", "catalog", { q, category, sort }],
    queryFn: () => api.get<StoreCatalog>("/api/store/catalog", { q, category, sort, limit: 60 }),
  });

  const active = useMemo(() => data?.categories.find((item) => item.slug === category), [data, category]);

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-24 pt-12">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-subtle">{active ? "Department" : "The catalogue"}</p>
          <h1 className="display mt-2 text-[clamp(36px,4.6vw,56px)] leading-[1.02]">{active ? active.name : "Everything we stock"}</h1>
          <p className="mt-3 max-w-[520px] text-[13.5px] leading-relaxed text-muted">
            {q
              ? `Showing results for “${q}”.`
              : active
                ? `A focused set of ${active.name.toLowerCase()} essentials — tested, priced honestly and shipped within a day.`
                : "Forty products, no filler. Filter by department, search for something specific, or sort by price."}
          </p>
        </div>
        <p className="text-[12px] text-subtle tabular">
          {isLoading ? "Loading…" : `${data?.total ?? 0} ${data?.total === 1 ? "product" : "products"}`}
        </p>
      </div>

      <div className="mt-8 flex flex-col gap-3 border-y border-line py-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => update("category", "")}
            className={cn(
              "h-8 shrink-0 rounded-full border px-3.5 text-[12px] font-medium transition-colors",
              category === "" ? "border-ink bg-ink text-paper" : "border-line text-ink-soft hover:border-line-strong",
            )}
          >
            All
          </button>
          {(data?.categories ?? []).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => update("category", item.slug)}
              className={cn(
                "h-8 shrink-0 rounded-full border px-3.5 text-[12px] font-medium transition-colors",
                category === item.slug ? "border-ink bg-ink text-paper" : "border-line text-ink-soft hover:border-line-strong",
              )}
            >
              {item.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label className="flex h-9 flex-1 items-center gap-2 rounded-full border border-line bg-surface px-3.5 lg:w-[240px]">
            <Search className="size-4 text-subtle" />
            <input
              defaultValue={q}
              key={q}
              onKeyDown={(event) => {
                if (event.key === "Enter") update("q", (event.target as HTMLInputElement).value.trim());
              }}
              placeholder="Search products"
              className="h-full w-full bg-transparent text-[12.5px] outline-none placeholder:text-subtle"
              aria-label="Search products"
            />
          </label>
          <select
            value={sort}
            onChange={(event) => update("sort", event.target.value)}
            aria-label="Sort products"
            className="h-9 rounded-full border border-line bg-surface pl-3.5 text-[12px] text-ink-soft"
          >
            {SORTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="mt-9 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="animate-pulse">
              <div className="aspect-[4/5] rounded-[22px] bg-paper-deep" />
              <div className="mt-4 h-3 w-2/3 rounded bg-paper-deep" />
              <div className="mt-2 h-3 w-1/3 rounded bg-paper-deep" />
            </div>
          ))}
        </div>
      ) : (data?.products ?? []).length === 0 ? (
        <div className="mt-16 rounded-[24px] border border-line bg-surface px-8 py-16 text-center">
          <p className="display text-[30px]">Nothing here yet</p>
          <p className="mx-auto mt-2 max-w-[360px] text-[13px] text-muted">Try a different department or a broader search — the catalogue is small but grows slowly.</p>
          <Link to="/shop" className="mt-6 inline-flex h-10 items-center rounded-full bg-ink px-5 text-[12.5px] font-medium text-paper">
            Clear filters
          </Link>
        </div>
      ) : (
        <div className="mt-9 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 xl:grid-cols-4">
          {(data?.products ?? []).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
