import { Link } from "react-router-dom";
import type { StoreProduct } from "@opencart/shared";
import { formatCents } from "@opencart/shared";
import { Bag, Check } from "@/components/icons";
import { ProductArt, Stars } from "@/components/product-art";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/cn";

export function ProductCard({ product, priority = false }: { product: StoreProduct; priority?: boolean }) {
  const { add } = useCart();
  const soldOut = product.stock <= 0;
  const discount = product.compareAtCents && product.compareAtCents > product.priceCents ? Math.round((1 - product.priceCents / product.compareAtCents) * 100) : 0;

  return (
    <article className="group relative">
      <Link to={`/product/${product.slug}`} className="block focus-visible:outline-offset-4">
        <div className="relative overflow-hidden rounded-[22px]">
          <ProductArt
            slug={product.category?.slug}
            name={product.name}
            className={cn("aspect-[4/5] w-full transition-[transform,box-shadow] duration-500 group-hover:shadow-lift", priority && "shadow-soft")}
          />

          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            {discount > 0 && !soldOut ? (
              <span className="rounded-full bg-ink px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-paper">−{discount}%</span>
            ) : null}
            {soldOut ? (
              <span className="rounded-full bg-surface/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-danger backdrop-blur">Sold out</span>
            ) : product.stock <= 8 ? (
              <span className="rounded-full bg-white/70 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.1em] text-ink/70 backdrop-blur">
                Only {product.stock} left
              </span>
            ) : null}
          </div>

          <button
            type="button"
            disabled={soldOut}
            onClick={(event) => {
              event.preventDefault();
              add({
                id: product.id,
                slug: product.slug,
                name: product.name,
                priceCents: product.priceCents,
                category: product.category?.name ?? null,
                stock: product.stock,
              });
            }}
            aria-label={`Add ${product.name} to bag`}
            className={cn(
              "absolute bottom-3 right-3 grid size-10 place-items-center rounded-full bg-surface text-ink shadow-[0_10px_24px_-14px_rgba(31,26,15,0.6)] transition-all duration-300",
              "hover:bg-ink hover:text-paper disabled:pointer-events-none disabled:opacity-40",
              "translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100 max-md:translate-y-0 max-md:opacity-100",
            )}
          >
            <Bag className="size-[17px]" />
          </button>
        </div>

        <div className="mt-3.5 px-0.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-subtle">{product.category?.name ?? "OpenCart"}</p>
              <h3 className="mt-1 truncate text-[14px] font-medium leading-snug text-ink">{product.name}</h3>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[13.5px] font-semibold tabular">{formatCents(product.priceCents)}</p>
              {product.compareAtCents && product.compareAtCents > product.priceCents ? (
                <p className="text-[11.5px] text-subtle line-through tabular">{formatCents(product.compareAtCents)}</p>
              ) : null}
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <Stars rating={product.rating} />
            {product.stock > 8 ? (
              <span className="inline-flex items-center gap-1 text-[11px] text-success">
                <Check className="size-3.5" />
                In stock
              </span>
            ) : null}
          </div>
        </div>
      </Link>
    </article>
  );
}
