import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import type { StoreCatalog } from "@opencart/shared";
import { formatCents } from "@opencart/shared";
import { ArrowRight, Bag, Menu, Search, X } from "@/components/icons";
import { BrandMark } from "@/components/brand";
import { ProductArt } from "@/components/product-art";
import { api } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { isStaff, signOut, useSession } from "@/lib/session";
import { cn } from "@/lib/cn";

const LINKS = [
  { label: "Shop all", to: "/shop" },
  { label: "Categories", to: "/#categories" },
  { label: "Story", to: "/#story" },
];

function SearchBox({ variant, onNavigate }: { variant: "desktop" | "mobile"; onNavigate?: () => void }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [debounced, setDebounced] = useState("");
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim()), 220);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const { data, isFetching } = useQuery({
    queryKey: ["store", "search", debounced],
    queryFn: () => api.get<StoreCatalog>("/api/store/catalog", { q: debounced, limit: 5, sort: "best-selling" }),
    enabled: open && debounced.length >= 2,
    staleTime: 30_000,
  });

  const results = data?.products ?? [];
  const showPanel = open && debounced.length >= 2;

  const go = (path: string) => {
    setOpen(false);
    setQuery("");
    onNavigate?.();
    navigate(path);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    go(query.trim() ? `/shop?q=${encodeURIComponent(query.trim())}` : "/shop");
  };

  return (
    <div ref={wrapRef} className={cn("relative", variant === "desktop" ? "hidden md:block" : "w-full")}>
      <form
        onSubmit={submit}
        className={cn(
          "flex items-center gap-2 rounded-full border bg-surface",
          variant === "desktop" ? "h-10 border-line px-3.5" : "border-line px-4 py-2.5",
        )}
      >
        <Search className="size-4 shrink-0 text-subtle" />
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search the catalogue"
          className={cn(
            "bg-transparent outline-none placeholder:text-subtle",
            variant === "desktop" ? "w-40 text-[12.5px] lg:w-48" : "w-full text-[13px]",
          )}
          aria-label="Search products"
          aria-expanded={showPanel}
          role="combobox"
          aria-controls="search-suggestions"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setDebounced("");
            }}
            aria-label="Clear search"
            className="text-subtle transition-colors hover:text-ink"
          >
            <X className="size-3.5" />
          </button>
        ) : null}
      </form>

      <AnimatePresence>
        {showPanel ? (
          <motion.div
            id="search-suggestions"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className={cn(
              "absolute z-50 overflow-hidden rounded-[18px] border border-line bg-surface shadow-lift",
              variant === "desktop" ? "left-0 top-12 w-[340px]" : "inset-x-0 top-[52px]",
            )}
          >
            {results.length === 0 ? (
              <p className="px-4 py-5 text-[12.5px] text-muted">
                {isFetching ? "Searching…" : `Nothing matches “${debounced}” yet.`}
              </p>
            ) : (
              <ul className="p-1.5">
                {results.map((product) => (
                  <li key={product.id}>
                    <button
                      type="button"
                      onClick={() => go(`/product/${product.slug}`)}
                      className="flex w-full items-center gap-3 rounded-[12px] px-2.5 py-2 text-left transition-colors hover:bg-paper"
                    >
                      <ProductArt slug={product.category?.slug} name={product.name} className="size-9 shrink-0 rounded-[9px]" showChip={false} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-medium">{product.name}</span>
                        <span className="block truncate text-[10.5px] text-subtle">{product.category?.name ?? "OpenCart"}</span>
                      </span>
                      <span className="shrink-0 text-[12px] font-medium tabular">{formatCents(product.priceCents)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              onClick={() => go(`/shop?q=${encodeURIComponent(debounced)}`)}
              className="flex w-full items-center justify-between border-t border-line px-4 py-2.5 text-[11.5px] font-medium text-ink-soft transition-colors hover:bg-paper"
            >
              See all results for “{debounced}”
              <ArrowRight className="size-3.5" />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function SiteHeader() {
  const { count, openBag } = useCart();
  const { data: user } = useSession();
  const [accountOpen, setAccountOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-40">
      <div className={cn("transition-[padding] duration-300 ease-out", scrolled ? "px-2.5 pt-2.5 sm:px-5 sm:pt-3" : "px-0 pt-0")}>
        <div
          className={cn(
            "mx-auto flex h-[70px] max-w-[1240px] items-center gap-3 px-4 transition-[background-color,border-color,border-radius,box-shadow,max-width] duration-300 ease-out sm:gap-4 sm:px-5",
            scrolled
              ? "rounded-full border border-line bg-surface/85 shadow-[0_18px_40px_-28px_rgba(31,26,15,0.45)] backdrop-blur-xl lg:max-w-[1160px]"
              : "border-b border-transparent bg-transparent",
          )}
        >
          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            className="grid size-9 place-items-center rounded-full text-ink transition-colors hover:bg-paper-deep lg:hidden"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>

          <Link to="/" className="flex items-center gap-2.5">
            <BrandMark size={34} />
            <span className="display text-[23px] leading-none tracking-[-0.03em]">OpenCart</span>
          </Link>

          <nav className="ml-6 hidden items-center gap-7 text-[13px] text-ink-soft lg:flex">
            {LINKS.map((link) => (
              <a key={link.to} href={link.to} className="group relative py-2 transition-colors hover:text-ink">
                {link.label}
                <span className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-ink transition-transform duration-300 group-hover:scale-x-100" />
              </a>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            <SearchBox variant="desktop" />

            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountOpen((value) => !value)}
                  className="flex h-10 items-center gap-2 rounded-full border border-line bg-surface pl-1.5 pr-3.5 text-[12.5px] font-medium transition-colors hover:border-line-strong"
                  aria-expanded={accountOpen}
                  aria-label="Account menu"
                >
                  <span className="grid size-7 place-items-center rounded-full bg-accent-soft text-[11px] font-semibold text-accent-ink">
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="hidden max-w-[90px] truncate sm:inline">{user.name.split(" ")[0]}</span>
                </button>
                {accountOpen ? (
                  <div className="absolute right-0 top-12 w-[210px] overflow-hidden rounded-[16px] border border-line bg-surface p-1.5 shadow-lift">
                    <div className="px-3 py-2">
                      <p className="truncate text-[12.5px] font-medium">{user.name}</p>
                      <p className="truncate text-[11px] text-subtle">{isStaff(user) ? "Seller account" : "Buyer account"}</p>
                    </div>
                    {isStaff(user) ? (
                      <a href="/admin" onClick={() => setAccountOpen(false)} className="block rounded-[10px] px-3 py-2 text-[12px] text-ink-soft hover:bg-paper">
                        Seller dashboard
                      </a>
                    ) : null}
                    <Link to="/" onClick={() => setAccountOpen(false)} className="block rounded-[10px] px-3 py-2 text-[12px] text-ink-soft hover:bg-paper">
                      Storefront
                    </Link>
                    <button
                      type="button"
                      onClick={() => void signOut()}
                      className="block w-full rounded-[10px] px-3 py-2 text-left text-[12px] text-danger hover:bg-paper"
                    >
                      Sign out
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <Link
                to="/login"
                className="flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium text-ink-soft transition-colors hover:bg-paper-deep hover:text-ink"
              >
                Sign in
              </Link>
            )}

            <button
              type="button"
              onClick={openBag}
              className="relative flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-[12.5px] font-medium transition-colors hover:border-line-strong"
              aria-label={`Open bag, ${count} items`}
            >
              <Bag className="size-[17px]" />
              <span className="hidden sm:inline">Bag</span>
              <span className="grid min-w-5 place-items-center rounded-full bg-ink px-1.5 text-[10.5px] font-semibold text-paper tabular">{count}</span>
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {menuOpen ? (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden px-2.5 pt-2 sm:px-5 lg:hidden"
            >
              <div className="mx-auto flex max-w-[1160px] flex-col gap-1 rounded-[24px] border border-line bg-surface p-2.5 shadow-lift">
                {LINKS.map((link) => (
                  <a
                    key={link.to}
                    href={link.to}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between rounded-xl px-3 py-2.5 text-[14px] hover:bg-paper-deep"
                  >
                    {link.label}
                  </a>
                ))}
                <div className="mt-2">
                  <SearchBox variant="mobile" onNavigate={() => setMenuOpen(false)} />
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </header>
  );
}
