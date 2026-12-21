import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import type { StoreCatalog } from "@opencart/shared";
import { formatCents } from "@opencart/shared";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";

import { BrandMark } from "@/components/common/brand";
import {
  ArrowRight,
  Bag,
  Bell,
  ChevronDown,
  HeartOutline,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  Store,
  User,
  X,
} from "@/components/common/icons";
import { ThemeToggle } from "@/components/common/theme-toggle";
import { signOut } from "@/features/auth/services/auth-service";
import { ProductArt } from "@/features/product/components/product-art";
import { useSession } from "@/hooks/use-session";
import { api } from "@/services/api-client";
import { useCart } from "@/stores/cart-store";
import { cn } from "@/utils/cn";
import { isStaff } from "@/utils/session";

const ACCOUNT_LINKS = [
  { label: "My profile", to: "/account#profile", Icon: User },
  { label: "Favourites", to: "/account#favorites", Icon: HeartOutline },
  { label: "Orders", to: "/account#orders", Icon: Package },
  { label: "Notifications", to: "/account#notifications", Icon: Bell },
  { label: "Settings", to: "/account#settings", Icon: Settings },
];

const LINKS = [
  { label: "Shop all", to: "/shop" },
  { label: "Categories", to: "/#categories" },
  { label: "About", to: "/pages/about-us" },
];

function SearchBox({
  variant,
  onNavigate,
}: {
  variant: "desktop" | "mobile";
  onNavigate?: () => void;
}) {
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
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node))
        setOpen(false);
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
    queryFn: () =>
      api.get<StoreCatalog>("/api/store/catalog", {
        q: debounced,
        limit: 5,
        sort: "best-selling",
      }),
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
    <div
      ref={wrapRef}
      className={cn(
        "relative",
        variant === "desktop" ? "hidden md:block" : "w-full"
      )}
    >
      <form
        onSubmit={submit}
        className={cn(
          "bg-surface flex items-center gap-2 rounded-full border",
          variant === "desktop"
            ? "border-line h-10 px-3.5"
            : "border-line px-4 py-2.5"
        )}
      >
        <Search className="text-subtle size-4 shrink-0" />
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search the catalogue"
          className={cn(
            "placeholder:text-subtle bg-transparent outline-none",
            variant === "desktop"
              ? "w-40 text-[12.5px] lg:w-48"
              : "w-full text-[13px]"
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
            className="text-subtle hover:text-ink transition-colors"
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
              "border-line bg-surface shadow-lift absolute z-50 overflow-hidden rounded-[18px] border",
              variant === "desktop"
                ? "top-12 left-0 w-[340px]"
                : "inset-x-0 top-[52px]"
            )}
          >
            {results.length === 0 ? (
              <p className="text-muted px-4 py-5 text-[12.5px]">
                {isFetching
                  ? "Searching…"
                  : `Nothing matches “${debounced}” yet.`}
              </p>
            ) : (
              <ul className="p-1.5">
                {results.map((product) => (
                  <li key={product.id}>
                    <button
                      type="button"
                      onClick={() => go(`/product/${product.slug}`)}
                      className="hover:bg-paper flex w-full items-center gap-3 rounded-[12px] px-2.5 py-2 text-left transition-colors"
                    >
                      <ProductArt
                        slug={product.category?.slug}
                        name={product.name}
                        className="size-9 shrink-0 rounded-[9px]"
                        showChip={false}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-medium">
                          {product.name}
                        </span>
                        <span className="text-subtle block truncate text-[10.5px]">
                          {product.category?.name ?? "OpenCart"}
                        </span>
                      </span>
                      <span className="tabular shrink-0 text-[12px] font-medium">
                        {formatCents(product.priceCents)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              onClick={() => go(`/shop?q=${encodeURIComponent(debounced)}`)}
              className="border-line text-ink-soft hover:bg-paper flex w-full items-center justify-between border-t px-4 py-2.5 text-[11.5px] font-medium transition-colors"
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
  const accountRef = useRef<HTMLDivElement | null>(null);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const avatarSrc = user
    ? user.image?.trim() ||
      `https://api.dicebear.com/11.x/glass/svg?animation=true&seed=${encodeURIComponent(user.email || user.id)}`
    : null;

  const { data: navCatalog } = useQuery({
    queryKey: ["store", "catalog", "nav"],
    queryFn: () => api.get<StoreCatalog>("/api/store/catalog", { limit: 1 }),
    staleTime: 5 * 60_000,
  });
  const categories = navCatalog?.categories ?? [];

  useEffect(() => {
    if (!categoriesOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCategoriesOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [categoriesOpen]);

  useEffect(() => {
    if (!accountOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (
        accountRef.current &&
        !accountRef.current.contains(event.target as Node)
      )
        setAccountOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAccountOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [accountOpen]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-40">
      <div
        className={cn(
          "transition-[padding] duration-300 ease-out",
          scrolled ? "pt-2.5 sm:pt-3" : "pt-0"
        )}
      >
        <div
          className={cn(
            "mx-2.5 flex h-[70px] max-w-[1240px] items-center gap-3 rounded-full px-2.5 transition-[background-color,border-color,box-shadow] duration-300 ease-out sm:mx-auto sm:gap-4 sm:px-5",
            scrolled
              ? "border-line bg-surface/85 border shadow-[0_18px_40px_-28px_rgba(31,26,15,0.45)] backdrop-blur-xl"
              : "border border-transparent bg-transparent"
          )}
        >
          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            className="text-ink hover:bg-paper-deep grid size-9 place-items-center rounded-full transition-colors lg:hidden"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>

          <Link to="/" className="flex items-center gap-2.5">
            <BrandMark size={34} />
            <span className="display text-[23px] leading-none tracking-[-0.03em]">
              OpenCart
            </span>
          </Link>

          <nav className="text-ink-soft ml-6 hidden items-center gap-7 text-[13px] lg:flex">
            <Link
              to="/shop"
              className="group hover:text-ink relative py-2 transition-colors"
            >
              Shop all
              <span className="bg-ink absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 transition-transform duration-300 group-hover:scale-x-100" />
            </Link>

            <div
              className="relative"
              onMouseEnter={() => setCategoriesOpen(true)}
              onMouseLeave={() => setCategoriesOpen(false)}
              onFocus={() => setCategoriesOpen(true)}
              onBlur={(event) => {
                if (
                  !event.currentTarget.contains(
                    event.relatedTarget as Node | null
                  )
                )
                  setCategoriesOpen(false);
              }}
            >
              <Link
                to="/#categories"
                aria-haspopup="menu"
                aria-expanded={categoriesOpen}
                className="group hover:text-ink flex items-center gap-1 py-2 transition-colors"
              >
                Categories
                <ChevronDown
                  className={cn(
                    "size-3.5 transition-transform duration-200",
                    categoriesOpen && "rotate-180"
                  )}
                />
                <span className="bg-ink absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 transition-transform duration-300 group-hover:scale-x-100" />
              </Link>

              {categoriesOpen ? (
                <div className="absolute top-full left-1/2 z-50 w-[440px] -translate-x-1/2 pt-2.5">
                  <div
                    role="menu"
                    aria-label="Departments"
                    className="border-line bg-surface shadow-lift grid grid-cols-2 gap-1 rounded-[18px] border p-2"
                  >
                    {categories.map((category) => (
                      <Link
                        key={category.id}
                        to={`/shop/${category.slug}`}
                        role="menuitem"
                        onClick={() => setCategoriesOpen(false)}
                        className="text-ink-soft hover:bg-paper hover:text-ink flex items-center justify-between gap-3 rounded-[12px] px-3 py-2 text-[12.5px] transition-colors"
                      >
                        <span className="truncate">{category.name}</span>
                        <span className="text-subtle tabular shrink-0 text-[11px]">
                          {category.count}
                        </span>
                      </Link>
                    ))}
                    <Link
                      to="/shop"
                      role="menuitem"
                      onClick={() => setCategoriesOpen(false)}
                      className="border-line text-ink col-span-2 mt-1 flex items-center justify-between gap-3 rounded-full border px-4 py-2.5 text-[12.5px] font-medium"
                    >
                      All departments
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>

            <Link
              to="/pages/about-us"
              className="group hover:text-ink relative py-2 transition-colors"
            >
              About
              <span className="bg-ink absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 transition-transform duration-300 group-hover:scale-x-100" />
            </Link>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <SearchBox variant="desktop" />

            <button
              type="button"
              onClick={openBag}
              className="border-line bg-surface text-ink hover:border-line-strong relative grid size-10 shrink-0 place-items-center rounded-full border transition-colors"
              aria-label={`Open bag, ${count} items`}
            >
              <Bag className="size-[18px]" />
              <span className="bg-ink text-paper ring-surface tabular absolute -top-0.5 -right-0.5 grid min-w-4.5 place-items-center rounded-full px-1 text-[9.5px] font-semibold ring-2">
                {count}
              </span>
            </button>

            <ThemeToggle className="hidden sm:grid" />

            {user ? (
              <div ref={accountRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAccountOpen((value) => !value)}
                  className="border-line bg-surface hover:border-line-strong grid size-10 shrink-0 place-items-center overflow-hidden rounded-full border p-[3px] transition-colors"
                  aria-expanded={accountOpen}
                  aria-label={`Account menu for ${user.name}`}
                >
                  <span className="bg-accent-soft text-accent-ink relative grid size-full place-items-center overflow-hidden rounded-full text-[11px] font-semibold">
                    {user.name.slice(0, 1).toUpperCase()}
                    {avatarSrc ? (
                      <img
                        src={avatarSrc}
                        alt=""
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 size-full object-cover"
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                        }}
                      />
                    ) : null}
                  </span>
                </button>
                {accountOpen ? (
                  <div className="border-line bg-surface shadow-lift absolute top-12 right-0 w-[232px] overflow-hidden rounded-[18px] border p-1.5">
                    <div className="border-line flex items-center gap-2.5 border-b px-2.5 pt-2 pb-2.5">
                      <span className="bg-accent-soft text-accent-ink grid size-8 shrink-0 place-items-center overflow-hidden rounded-full text-[11px] font-semibold">
                        {user.name.slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-medium">
                          {user.name}
                        </p>
                      </div>
                    </div>

                    <div className="mt-1.5 space-y-0.5">
                      {ACCOUNT_LINKS.map(({ label, to, Icon }) => (
                        <Link
                          key={to}
                          to={to}
                          onClick={() => setAccountOpen(false)}
                          className="text-ink-soft hover:bg-paper hover:text-ink flex items-center gap-2.5 rounded-[11px] px-2.5 py-2 text-[12.5px] transition-colors"
                        >
                          <Icon className="text-subtle size-4" />
                          {label}
                        </Link>
                      ))}
                      {isStaff(user) ? (
                        <a
                          href="/admin"
                          onClick={() => setAccountOpen(false)}
                          className="text-ink-soft hover:bg-paper hover:text-ink flex items-center gap-2.5 rounded-[11px] px-2.5 py-2 text-[12.5px] transition-colors"
                        >
                          <Store className="text-subtle size-4" />
                          Seller dashboard
                        </a>
                      ) : null}
                    </div>

                    <div className="border-line mt-1.5 border-t pt-1.5">
                      <button
                        type="button"
                        onClick={() => void signOut()}
                        className="text-danger hover:bg-danger/10 flex w-full items-center gap-2.5 rounded-[11px] px-2.5 py-2 text-left text-[12.5px] font-medium transition-colors"
                      >
                        <LogOut className="size-4" />
                        Log out
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <Link
                to="/login"
                className="btn-primary inline-flex h-10 shrink-0 items-center rounded-full px-5 text-[12.5px] font-medium whitespace-nowrap"
              >
                Sign in
              </Link>
            )}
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
              <div className="border-line bg-surface shadow-lift mx-auto flex max-w-[1160px] flex-col gap-1 rounded-[24px] border p-2.5">
                {LINKS.map((link) => (
                  <a
                    key={link.to}
                    href={link.to}
                    onClick={() => setMenuOpen(false)}
                    className="hover:bg-paper-deep flex items-center justify-between rounded-xl px-3 py-2.5 text-[14px]"
                  >
                    {link.label}
                  </a>
                ))}
                <div className="mt-2">
                  <SearchBox
                    variant="mobile"
                    onNavigate={() => setMenuOpen(false)}
                  />
                </div>
                <div className="hover:bg-paper-deep mt-1 flex items-center justify-between rounded-xl px-3 py-1.5">
                  <span className="text-[14px]">Appearance</span>
                  <ThemeToggle />
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </header>
  );
}
