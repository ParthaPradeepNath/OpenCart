import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Search } from "@/components/icons";

const DEPARTMENTS = [
  { name: "Audio", slug: "audio" },
  { name: "Computing", slug: "computing" },
  { name: "Gaming", slug: "gaming" },
  { name: "Home & Living", slug: "home-living" },
  { name: "Phones & Tablets", slug: "phones-tablets" },
  { name: "Wearables", slug: "wearables" },
];

export function NotFoundPage() {
  const navigate = useNavigate();
  const [term, setTerm] = useState("");

  return (
    <div className="mx-auto max-w-[720px] px-5 py-24 text-center">
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-subtle">404</p>
      <h1 className="display mt-3 text-[clamp(34px,4.6vw,52px)] leading-tight">This page moved on</h1>
      <p className="mx-auto mt-3 max-w-[420px] text-[13.5px] leading-relaxed text-muted">
        The link is old or mistyped. Search the catalogue, or start from a department.
      </p>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          navigate(term.trim() ? `/shop?q=${encodeURIComponent(term.trim())}` : "/shop");
        }}
        className="mx-auto mt-7 flex max-w-[420px] items-center gap-2 rounded-full border border-line bg-surface p-1.5 pl-4"
      >
        <Search className="size-4 shrink-0 text-subtle" />
        <input
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Search products"
          aria-label="Search products"
          className="h-9 min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-subtle"
        />
        <button type="submit" className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 text-[12px] font-medium text-paper">
          Search
          <ArrowRight className="size-3.5" />
        </button>
      </form>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
        {DEPARTMENTS.map((department) => (
          <Link
            key={department.slug}
            to={`/shop/${department.slug}`}
            className="inline-flex h-9 items-center rounded-full border border-line px-4 text-[12px] font-medium text-ink-soft transition-colors hover:border-line-strong hover:text-ink"
          >
            {department.name}
          </Link>
        ))}
      </div>

      <Link to="/" className="mt-9 inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 text-[12.5px] font-medium text-paper">
        Back to home
        <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}
