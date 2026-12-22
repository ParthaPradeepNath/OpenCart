import { useState } from "react";
import { Link } from "react-router-dom";

import type { ProductReviews as ProductReviewsPayload } from "@opencart/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";

import { Stars } from "@/features/product/components/product-art";
import { useSession } from "@/hooks/use-session";
import { api } from "@/services/api-client";
import { cn } from "@/utils/cn";

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function ProductReviews({
  slug,
  productId,
}: {
  slug: string;
  productId: string;
}) {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["store", "product", slug, "reviews"],
    queryFn: () =>
      api.get<ProductReviewsPayload>(
        `/api/store/products/${encodeURIComponent(slug)}/reviews`
      ),
    enabled: Boolean(slug),
  });

  const submit = useMutation({
    mutationFn: () =>
      api.post<{ rating: number }>("/api/account/reviews", {
        productId,
        rating,
        title: title.trim(),
        body: body.trim(),
      }),
    onSuccess: () => {
      setTitle("");
      setBody("");
      setRating(5);
      void queryClient.invalidateQueries({
        queryKey: ["store", "product", slug, "reviews"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["store", "product", slug],
      });
      toast.success("Review published");
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Couldn’t publish the review",
        { dismissible: true }
      );
    },
  });

  const summary = data?.summary;
  const total = summary?.count ?? 0;

  return (
    <section className="border-line mt-20 border-t pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-subtle text-[10.5px] font-semibold tracking-[0.18em] uppercase">
            Reviews
          </p>
          <h2 className="display mt-2 text-[clamp(26px,3vw,36px)] leading-tight">
            What buyers say
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <Stars rating={summary?.average ?? 0} />
          <p className="text-muted text-[12.5px]">
            {total === 0
              ? "No reviews yet"
              : `${summary?.average.toFixed(1)} · ${total} review${total === 1 ? "" : "s"}`}
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          {total > 0 ? (
            <div className="border-line bg-paper grid gap-2 rounded-[16px] border p-4 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-6">
              <p className="tabular text-[38px] leading-none font-semibold">
                {summary?.average.toFixed(1)}
              </p>
              <div className="space-y-1.5">
                {summary?.breakdown.map((row) => (
                  <div key={row.rating} className="flex items-center gap-2">
                    <span className="text-subtle w-8 text-[11px]">
                      {row.rating}★
                    </span>
                    <div className="bg-paper-deep h-1.5 flex-1 overflow-hidden rounded-full">
                      <div
                        className="bg-ink h-full rounded-full"
                        style={{
                          width: `${total === 0 ? 0 : (row.count / total) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-subtle tabular w-6 text-right text-[11px]">
                      {row.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {isLoading ? (
            <p className="text-subtle mt-6 text-[13px]">Loading reviews…</p>
          ) : total === 0 ? (
            <p className="text-muted mt-6 max-w-[420px] text-[13px] leading-relaxed">
              Nobody has reviewed this piece yet. If you own it, your notes help
              the next buyer.
            </p>
          ) : (
            <ul className="divide-line mt-6 divide-y">
              {data?.items.map((review) => (
                <li key={review.id} className="py-5 first:pt-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Stars rating={review.rating} />
                    <p className="text-[12.5px] font-medium">{review.author}</p>
                    {review.verified ? (
                      <span className="bg-success/12 text-success rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-[0.08em] uppercase">
                        Verified purchase
                      </span>
                    ) : null}
                    <span className="text-subtle ml-auto text-[11px]">
                      {formatDate(review.createdAt)}
                    </span>
                  </div>
                  {review.title ? (
                    <p className="mt-2 text-[13.5px] font-semibold">
                      {review.title}
                    </p>
                  ) : null}
                  {review.body ? (
                    <p className="text-muted mt-1 text-[13px] leading-relaxed">
                      {review.body}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="border-line bg-surface h-max rounded-[18px] border p-5">
          <h3 className="text-[14px] font-semibold">Write a review</h3>
          {!session ? (
            <>
              <p className="text-muted mt-1.5 text-[12.5px] leading-relaxed">
                Sign in to share how this piece has held up.
              </p>
              <Link
                to="/login"
                className="btn-primary mt-4 inline-flex h-9 items-center rounded-full px-4 text-[12px] font-medium"
              >
                Sign in
              </Link>
            </>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                submit.mutate();
              }}
              className="mt-3 space-y-3"
            >
              <div>
                <p className="text-subtle text-[10.5px] font-semibold tracking-[0.14em] uppercase">
                  Your rating
                </p>
                <div className="mt-1.5 flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-label={`${value} star${value === 1 ? "" : "s"}`}
                      aria-pressed={rating === value}
                      onClick={() => setRating(value)}
                      className={cn(
                        "text-[18px] leading-none transition-colors",
                        value <= rating ? "text-gold" : "text-line-strong"
                      )}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>
              <label className="block">
                <span className="text-subtle text-[10.5px] font-semibold tracking-[0.14em] uppercase">
                  Headline
                </span>
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={120}
                  placeholder="Sums it up in a line"
                  className="border-line focus:border-line-strong bg-paper placeholder:text-subtle mt-1.5 h-9 w-full rounded-[10px] border px-3 text-[12.5px] outline-none"
                />
              </label>
              <label className="block">
                <span className="text-subtle text-[10.5px] font-semibold tracking-[0.14em] uppercase">
                  Review
                </span>
                <textarea
                  value={body}
                  onChange={(event) => setBody(event.target.value)}
                  maxLength={2000}
                  rows={4}
                  placeholder="Fit, finish, how you use it…"
                  className="border-line focus:border-line-strong bg-paper placeholder:text-subtle mt-1.5 w-full resize-none rounded-[10px] border px-3 py-2 text-[12.5px] leading-relaxed outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={submit.isPending}
                className="btn-primary inline-flex h-9 items-center rounded-full px-4 text-[12px] font-medium disabled:opacity-60"
              >
                {submit.isPending ? "Publishing…" : "Publish review"}
              </button>
            </form>
          )}
        </aside>
      </div>
    </section>
  );
}
