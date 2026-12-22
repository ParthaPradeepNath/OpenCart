import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { ArrowRight, Search } from "@/components/common/icons";
import { useSeo } from "@/hooks/use-seo";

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

  useSeo({ title: "Page not found", path: "/404", noindex: true });
  const [term, setTerm] = useState("");

  return (
    <div className="mx-auto max-w-[720px] px-5 py-24 text-center">
      <p className="text-subtle text-[10.5px] font-semibold tracking-[0.18em] uppercase">
        404
      </p>
      <h1 className="display mt-3 text-[clamp(34px,4.6vw,52px)] leading-tight">
        This page moved on
      </h1>
      <p className="text-muted mx-auto mt-3 max-w-[420px] text-[13.5px] leading-relaxed">
        The link is old or mistyped. Search the catalogue, or start from a
        department.
      </p>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          navigate(
            term.trim() ? `/shop?q=${encodeURIComponent(term.trim())}` : "/shop"
          );
        }}
        className="border-line bg-surface mx-auto mt-7 flex max-w-[420px] items-center gap-2 rounded-full border p-1.5 pl-4"
      >
        <Search className="text-subtle size-4 shrink-0" />
        <input
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Search products"
          aria-label="Search products"
          className="placeholder:text-subtle h-9 min-w-0 flex-1 bg-transparent text-[13px] outline-none"
        />
        <button
          type="submit"
          className="btn-primary inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[12px] font-medium"
        >
          Search
          <ArrowRight className="size-3.5" />
        </button>
      </form>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
        {DEPARTMENTS.map((department) => (
          <Link
            key={department.slug}
            to={`/shop/${department.slug}`}
            className="border-line text-ink-soft hover:border-line-strong hover:text-ink inline-flex h-9 items-center rounded-full border px-4 text-[12px] font-medium transition-colors"
          >
            {department.name}
          </Link>
        ))}
      </div>

      <Link
        to="/"
        className="btn-primary mt-9 inline-flex h-11 items-center gap-2 rounded-full px-6 text-[12.5px] font-medium"
      >
        Back to home
        <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}
