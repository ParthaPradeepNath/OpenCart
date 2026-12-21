import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bag, Menu, Search, X } from "@/components/icons";
import { useCart } from "@/lib/cart";
import { isStaff, signOut, useSession } from "@/lib/session";
import { cn } from "@/lib/cn";

const LINKS = [
  { label: "Shop all", to: "/shop" },
  { label: "Categories", to: "/#categories" },
  { label: "Story", to: "/#story" },
];

export function SiteHeader() {
  const { count, openBag } = useCart();
  const { data: user } = useSession();
  const navigate = useNavigate();
  const [accountOpen, setAccountOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    navigate(query.trim() ? `/shop?q=${encodeURIComponent(query.trim())}` : "/shop");
    setMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40">
      <div className="bg-ink text-paper">
        <div className="mx-auto flex h-9 max-w-[1240px] items-center justify-between px-5 text-[11px] tracking-[0.08em] uppercase">
          <p>Free shipping over ₹1,499</p>
          <p className="hidden sm:block">30-day returns · Ships in 24 hours</p>
          <p className="hidden md:block">India · INR ₹</p>
        </div>
      </div>

      <div
        className={cn(
          "border-b border-line/80 bg-paper/85 backdrop-blur-xl transition-shadow",
          scrolled && "shadow-[0_18px_40px_-32px_rgba(31,26,15,0.55)]",
        )}
      >
        <div className="mx-auto flex h-[70px] max-w-[1240px] items-center gap-4 px-5">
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
            <span className="grid size-9 place-items-center rounded-[11px] bg-accent text-white shadow-[0_6px_16px_-8px_rgba(44,107,250,0.9)]">
              <Bag className="size-[18px]" />
            </span>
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
            <form onSubmit={submit} className="hidden items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-2 md:flex">
              <Search className="size-4 text-subtle" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search the catalogue"
                className="w-44 bg-transparent text-[12.5px] outline-none placeholder:text-subtle"
                aria-label="Search products"
              />
            </form>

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
              className="overflow-hidden border-t border-line lg:hidden"
            >
              <div className="mx-auto flex max-w-[1240px] flex-col gap-1 px-5 py-4">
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
                <form onSubmit={submit} className="mt-2 flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2.5">
                  <Search className="size-4 text-subtle" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search the catalogue"
                    className="w-full bg-transparent text-[13px] outline-none placeholder:text-subtle"
                    aria-label="Search products"
                  />
                </form>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </header>
  );
}
