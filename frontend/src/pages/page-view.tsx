import { Link, useParams } from "react-router-dom";

import type { StorePage, StorePageSummary } from "@opencart/shared";
import { useQuery } from "@tanstack/react-query";

import { ArrowLeft, ArrowRight, Check } from "@/components/common/icons";
import { useSeo } from "@/hooks/use-seo";
import { api } from "@/services/api-client";

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function PageView() {
  const { slug = "" } = useParams();

  const {
    data: page,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["store", "page", slug],
    queryFn: () =>
      api.get<StorePage>(`/api/store/pages/${encodeURIComponent(slug)}`),
    enabled: Boolean(slug),
    retry: false,
  });

  const { data: pages } = useQuery({
    queryKey: ["store", "pages"],
    queryFn: () => api.get<{ pages: StorePageSummary[] }>("/api/store/pages"),
    staleTime: 5 * 60_000,
  });

  useSeo({
    title: page?.title ?? "Help & policies",
    description: page?.excerpt || undefined,
    path: `/pages/${slug}`,
    type: "article",
    jsonLd: page
      ? {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: page.title,
          description: page.excerpt,
          url: `${window.location.origin}/pages/${page.slug}`,
          dateModified: page.updatedAt,
        }
      : undefined,
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[820px] animate-pulse space-y-4 px-5 py-16">
        <div className="bg-paper-deep h-3 w-24 rounded" />
        <div className="bg-paper-deep h-10 w-2/3 rounded" />
        <div className="bg-paper-deep h-3 w-full rounded" />
        <div className="bg-paper-deep h-3 w-5/6 rounded" />
      </div>
    );
  }

  if (isError || !page) {
    return (
      <div className="mx-auto max-w-[560px] px-5 py-24 text-center">
        <h1 className="display text-[34px]">That page isn’t published</h1>
        <p className="text-muted mt-2 text-[13px]">
          It may have been renamed, or the seller hasn’t published it yet.
        </p>
        <Link
          to="/"
          className="btn-primary mt-6 inline-flex h-10 items-center rounded-full px-5 text-[12.5px] font-medium"
        >
          Back to the shop
        </Link>
      </div>
    );
  }

  const paragraphs = page.body.split(/\n{2,}/).filter(Boolean);

  return (
    <div className="mx-auto grid max-w-[1080px] gap-12 px-5 pt-12 pb-24 lg:grid-cols-[1fr_260px]">
      <article>
        <Link
          to="/"
          className="text-muted hover:text-ink inline-flex items-center gap-1.5 text-[11.5px] font-medium"
        >
          <ArrowLeft className="size-3.5" />
          Back to the shop
        </Link>
        <p className="text-subtle mt-6 text-[10.5px] font-semibold tracking-[0.18em] uppercase">
          Help & policies
        </p>
        <h1 className="display mt-2 text-[clamp(34px,4.4vw,52px)] leading-[1.04]">
          {page.title}
        </h1>
        <p className="text-muted mt-3 max-w-[560px] text-[14px] leading-relaxed">
          {page.excerpt}
        </p>
        <p className="text-subtle mt-4 text-[11px]">
          Last updated {formatDate(page.updatedAt)}
        </p>

        <div className="border-line mt-8 space-y-5 border-t pt-8">
          {paragraphs.map((paragraph) => (
            <p
              key={paragraph.slice(0, 32)}
              className="text-ink-soft max-w-[620px] text-[14px] leading-[1.75]"
            >
              {paragraph}
            </p>
          ))}
        </div>

        <div className="border-line bg-surface mt-10 flex flex-wrap items-center gap-3 rounded-[18px] border px-5 py-4">
          <Check className="text-success size-4" />
          <p className="text-ink-soft text-[12.5px]">
            Still unsure? Write to hello@opencart.dev and a person replies.
          </p>
          <a
            href="mailto:hello@opencart.dev"
            className="text-accent ml-auto inline-flex items-center gap-1 text-[12px] font-medium hover:underline"
          >
            Email us
            <ArrowRight className="size-3.5" />
          </a>
        </div>
      </article>

      <aside className="lg:pt-16">
        <p className="text-subtle text-[10.5px] font-semibold tracking-[0.16em] uppercase">
          More help
        </p>
        <ul className="mt-3 space-y-1.5">
          {(pages?.pages ?? []).map((item) => (
            <li key={item.slug}>
              <Link
                to={`/pages/${item.slug}`}
                className={
                  item.slug === slug
                    ? "bg-surface text-ink block rounded-[10px] px-3 py-2 text-[12.5px] font-medium"
                    : "text-ink-soft hover:bg-surface hover:text-ink block rounded-[10px] px-3 py-2 text-[12.5px] transition-colors"
                }
              >
                {item.title}
              </Link>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
