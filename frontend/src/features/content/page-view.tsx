import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import type { StorePage, StorePageSummary } from "@opencart/shared";
import { ArrowLeft, ArrowRight, Check } from "@/components/icons";
import { api } from "@/lib/api";

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

export function PageView() {
  const { slug = "" } = useParams();

  const { data: page, isLoading, isError } = useQuery({
    queryKey: ["store", "page", slug],
    queryFn: () => api.get<StorePage>(`/api/store/pages/${encodeURIComponent(slug)}`),
    enabled: Boolean(slug),
    retry: false,
  });

  const { data: pages } = useQuery({
    queryKey: ["store", "pages"],
    queryFn: () => api.get<{ pages: StorePageSummary[] }>("/api/store/pages"),
    staleTime: 5 * 60_000,
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[820px] animate-pulse space-y-4 px-5 py-16">
        <div className="h-3 w-24 rounded bg-paper-deep" />
        <div className="h-10 w-2/3 rounded bg-paper-deep" />
        <div className="h-3 w-full rounded bg-paper-deep" />
        <div className="h-3 w-5/6 rounded bg-paper-deep" />
      </div>
    );
  }

  if (isError || !page) {
    return (
      <div className="mx-auto max-w-[560px] px-5 py-24 text-center">
        <h1 className="display text-[34px]">That page isn’t published</h1>
        <p className="mt-2 text-[13px] text-muted">It may have been renamed, or the seller hasn’t published it yet.</p>
        <Link to="/" className="mt-6 inline-flex h-10 items-center rounded-full bg-ink px-5 text-[12.5px] font-medium text-paper">
          Back to the shop
        </Link>
      </div>
    );
  }

  const paragraphs = page.body.split(/\n{2,}/).filter(Boolean);

  return (
    <div className="mx-auto grid max-w-[1080px] gap-12 px-5 pb-24 pt-12 lg:grid-cols-[1fr_260px]">
      <article>
        <Link to="/" className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-muted hover:text-ink">
          <ArrowLeft className="size-3.5" />
          Back to the shop
        </Link>
        <p className="mt-6 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-subtle">Help & policies</p>
        <h1 className="display mt-2 text-[clamp(34px,4.4vw,52px)] leading-[1.04]">{page.title}</h1>
        <p className="mt-3 max-w-[560px] text-[14px] leading-relaxed text-muted">{page.excerpt}</p>
        <p className="mt-4 text-[11px] text-subtle">Last updated {formatDate(page.updatedAt)}</p>

        <div className="mt-8 space-y-5 border-t border-line pt-8">
          {paragraphs.map((paragraph) => (
            <p key={paragraph.slice(0, 32)} className="max-w-[620px] text-[14px] leading-[1.75] text-ink-soft">
              {paragraph}
            </p>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-3 rounded-[18px] border border-line bg-surface px-5 py-4">
          <Check className="size-4 text-success" />
          <p className="text-[12.5px] text-ink-soft">Still unsure? Write to hello@opencart.dev and a person replies.</p>
          <a href="mailto:hello@opencart.dev" className="ml-auto inline-flex items-center gap-1 text-[12px] font-medium text-accent hover:underline">
            Email us
            <ArrowRight className="size-3.5" />
          </a>
        </div>
      </article>

      <aside className="lg:pt-16">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-subtle">More help</p>
        <ul className="mt-3 space-y-1.5">
          {(pages?.pages ?? []).map((item) => (
            <li key={item.slug}>
              <Link
                to={`/pages/${item.slug}`}
                className={
                  item.slug === slug
                    ? "block rounded-[10px] bg-surface px-3 py-2 text-[12.5px] font-medium text-ink"
                    : "block rounded-[10px] px-3 py-2 text-[12.5px] text-ink-soft transition-colors hover:bg-surface hover:text-ink"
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
