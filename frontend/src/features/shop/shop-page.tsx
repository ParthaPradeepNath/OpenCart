import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import type { StoreCatalog } from "@opencart/shared";
import { ArrowRight, Check, Filter, Search, Sparkles, Star, X } from "@/components/icons";
import { ProductCard } from "@/components/product-card";
import { api } from "@/lib/api";
import { PRICE_BANDS } from "@/lib/shopping";
import { cn } from "@/lib/cn";

const SORTS = [
  { value: "featured", label: "Featured" },
  { value: "best-selling", label: "Best selling" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price · low to high" },
  { value: "price-desc", label: "Price · high to low" },
  { value: "rating", label: "Top rated" },
];

const DEPARTMENT_COPY: Record<string, { tagline: string; blurb: string }> = {
  audio: {
    tagline: "Listen closer",
    blurb: "Headphones, speakers and recording gear picked for how they sound in a real room, not on a spec sheet.",
  },
  wearables: {
    tagline: "Carry less, know more",
    blurb: "Watches and bands that survive a week of real use, with batteries that keep their promise.",
  },
  "phones-tablets": {
    tagline: "Screens worth staring at",
    blurb: "Devices chosen for display quality, honest battery life and cases that actually protect them.",
  },
  computing: {
    tagline: "Desks that work",
    blurb: "Laptops, displays and input devices for long days — quiet, sturdy and repairable.",
  },
  gaming: {
    tagline: "Built for the long session",
    blurb: "Consoles, controllers and headsets that hold up past the first month of enthusiasm.",
  },
  "home-living": {
    tagline: "Things that stay",
    blurb: "Lighting, furniture and kitchen pieces that earn their corner of the room for years.",
  },
};

export function ShopPage() {
  const { category: routeCategory } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const q = params.get("q") ?? "";
  const sort = params.get("sort") ?? "featured";
  const price = params.get("price") ?? "";
  const rating = params.get("rating") === "1";
  const stock = params.get("stock") === "1";
  const sale = params.get("sale") === "1";
  const category = routeCategory ?? "";

  const [term, setTerm] = useState(q);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    setTerm(q);
  }, [q]);

  const band = PRICE_BANDS.find((item) => item.id === price);

  const filters = { q, sort, price, rating, stock, sale, category };

  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage, isError, refetch } = useInfiniteQuery({
    queryKey: ["store", "catalog", filters],
    queryFn: ({ pageParam }) =>
      api.get<StoreCatalog>("/api/store/catalog", {
        q,
        sort,
        category,
        page: pageParam,
        limit: 24,
        minPriceCents: band?.minPriceCents,
        maxPriceCents: band?.maxPriceCents,
        minRating: rating ? 4 : undefined,
        inStock: stock ? 1 : undefined,
        onSale: sale ? 1 : undefined,
      }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });

  const products = useMemo(() => data?.pages.flatMap((page) => page.products) ?? [], [data]);
  const categories = data?.pages[0]?.categories ?? [];
  const total = data?.pages[0]?.total ?? 0;
  const facets = data?.pages[0]?.facets;
  const active = categories.find((item) => item.slug === category);
  const copy = category ? DEPARTMENT_COPY[category] : undefined;

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const activeFilterCount = [price, rating, stock, sale].filter(Boolean).length;

  const clearFilters = () => {
    const next = new URLSearchParams(params);
    ["price", "rating", "stock", "sale"].forEach((key) => next.delete(key));
    setParams(next, { replace: true });
  };

  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-24 pt-10">
      <nav className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-subtle" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-ink">
          Home
        </Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-ink">
          Shop
        </Link>
        {active ? (
          <>
            <span>/</span>
            <span className="text-ink-soft">{active.name}</span>
          </>
        ) : null}
      </nav>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-subtle">
            {active ? (copy?.tagline ?? "Department") : q ? "Search results" : "The catalogue"}
          </p>
          <h1 className="display mt-2 text-[clamp(34px,4.4vw,54px)] leading-[1.02]">{active ? active.name : q ? `“${q}”` : "Everything we stock"}</h1>
          <p className="mt-3 max-w-[560px] text-[13.5px] leading-relaxed text-muted">
            {q
              ? `Showing what matches “${q}”. Clear the search to see the full catalogue.`
              : active
                ? (copy?.blurb ?? `A focused set of ${active.name.toLowerCase()} essentials — tested, priced honestly and shipped within a day.`)
                : "A deliberately small catalogue. Filter by department, price or rating, or search for something specific."}
          </p>
        </div>
        <p className="text-[12px] text-subtle tabular">
          {isLoading ? "Loading…" : `${total} ${total === 1 ? "product" : "products"}`}
        </p>
      </div>

      <div className="mt-8 flex flex-col gap-3 border-y border-line py-3.5">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => navigate(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop")}
            className={cn(
              "h-8 shrink-0 rounded-full border px-3.5 text-[12px] font-medium transition-colors",
              !category ? "border-ink bg-ink text-paper" : "border-line text-ink-soft hover:border-line-strong",
            )}
          >
            All
          </button>
          {categories.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(q ? `/shop/${item.slug}?q=${encodeURIComponent(q)}` : `/shop/${item.slug}`)}
              className={cn(
                "h-8 shrink-0 rounded-full border px-3.5 text-[12px] font-medium transition-colors",
                category === item.slug ? "border-ink bg-ink text-paper" : "border-line text-ink-soft hover:border-line-strong",
              )}
            >
              {item.name}
              <span className="ml-1.5 text-[10.5px] text-subtle tabular">{item.count}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex h-9 flex-1 items-center gap-2 rounded-full border border-line bg-surface px-3.5 lg:max-w-[320px]">
            <Search className="size-4 shrink-0 text-subtle" />
            <input
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") update("q", term.trim());
              }}
              placeholder="Search products"
              className="h-full w-full bg-transparent text-[12.5px] outline-none placeholder:text-subtle"
              aria-label="Search products"
            />
            {term ? (
              <button
                type="button"
                onClick={() => {
                  setTerm("");
                  update("q", "");
                }}
                aria-label="Clear search"
                className="text-subtle hover:text-ink"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </label>

          <button
            type="button"
            onClick={() => setFiltersOpen((value) => !value)}
            aria-expanded={filtersOpen}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-medium transition-colors",
              filtersOpen || activeFilterCount > 0 ? "border-ink text-ink" : "border-line text-ink-soft hover:border-line-strong",
            )}
          >
            <Filter className="size-3.5" />
            Filters
            {activeFilterCount > 0 ? (
              <span className="grid size-4 place-items-center rounded-full bg-ink text-[9.5px] text-paper tabular">{activeFilterCount}</span>
            ) : null}
          </button>

          <select
            value={sort}
            onChange={(event) => update("sort", event.target.value)}
            aria-label="Sort products"
            className="h-9 shrink-0 rounded-full border border-line bg-surface pl-3.5 pr-2 text-[12px] text-ink-soft"
          >
            {SORTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {filtersOpen ? (
          <div className="animate-rise flex flex-wrap items-center gap-2 rounded-[16px] border border-line bg-surface p-3">
            <span className="mr-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-subtle">Price</span>
            {PRICE_BANDS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => update("price", price === item.id ? "" : item.id)}
                className={cn(
                  "h-8 rounded-full border px-3 text-[11.5px] transition-colors",
                  price === item.id ? "border-ink bg-ink text-paper" : "border-line text-ink-soft hover:border-line-strong",
                )}
              >
                {item.label}
              </button>
            ))}
            <span className="mx-1 hidden h-4 w-px bg-line sm:block" />
            <button
              type="button"
              onClick={() => update("rating", rating ? "" : "1")}
              className={cn(
                "inline-flex h-8 items-center gap-1 rounded-full border px-3 text-[11.5px] transition-colors",
                rating ? "border-ink bg-ink text-paper" : "border-line text-ink-soft hover:border-line-strong",
              )}
            >
              <Star className="size-3" /> 4 and up
            </button>
            <button
              type="button"
              onClick={() => update("stock", stock ? "" : "1")}
              className={cn(
                "inline-flex h-8 items-center gap-1 rounded-full border px-3 text-[11.5px] transition-colors",
                stock ? "border-ink bg-ink text-paper" : "border-line text-ink-soft hover:border-line-strong",
              )}
            >
              <Check className="size-3" /> In stock
            </button>
            <button
              type="button"
              onClick={() => update("sale", sale ? "" : "1")}
              className={cn(
                "inline-flex h-8 items-center gap-1 rounded-full border px-3 text-[11.5px] transition-colors",
                sale ? "border-ink bg-ink text-paper" : "border-line text-ink-soft hover:border-line-strong",
              )}
            >
              <Sparkles className="size-3" /> On sale
              {facets && facets.onSaleCount > 0 ? <span className="text-[10px] opacity-70 tabular">{facets.onSaleCount}</span> : null}
            </button>
            {activeFilterCount > 0 ? (
              <button type="button" onClick={clearFilters} className="ml-auto text-[11.5px] text-muted underline-offset-2 hover:text-ink hover:underline">
                Clear filters
              </button>
            ) : null}
          </div>
        ) : null}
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
      ) : isError ? (
        <div className="mt-16 rounded-[24px] border border-line bg-surface px-8 py-14 text-center">
          <p className="display text-[26px]">The catalogue didn’t load</p>
          <p className="mx-auto mt-2 max-w-[380px] text-[13px] text-muted">Something interrupted the request. Try again — nothing in your bag is lost.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-6 inline-flex h-10 items-center rounded-full bg-ink px-5 text-[12.5px] font-medium text-paper"
          >
            Try again
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="mt-16 rounded-[24px] border border-line bg-surface px-8 py-16 text-center">
          <p className="display text-[30px]">Nothing here yet</p>
          <p className="mx-auto mt-2 max-w-[400px] text-[13px] text-muted">
            Nothing matches those filters. Try a broader search, or start from one of the departments.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                clearFilters();
                navigate("/shop");
              }}
              className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-[12.5px] font-medium text-paper"
            >
              Clear everything
            </button>
            {categories.slice(0, 3).map((item) => (
              <Link
                key={item.id}
                to={`/shop/${item.slug}`}
                className="inline-flex h-10 items-center rounded-full border border-line-strong px-4 text-[12.5px] font-medium text-ink transition-colors hover:bg-paper"
              >
                {item.name}
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="mt-9 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          <div className="mt-12 flex flex-col items-center gap-3">
            <p className="text-[11.5px] text-subtle tabular">
              Showing {products.length} of {total}
            </p>
            {hasNextPage ? (
              <button
                type="button"
                onClick={() => void fetchNextPage()}
                disabled={isFetchingNextPage}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-line-strong px-6 text-[12.5px] font-medium text-ink transition-colors hover:bg-surface disabled:opacity-60"
              >
                {isFetchingNextPage ? "Loading…" : "Load more"}
                <ArrowRight className="size-4" />
              </button>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
