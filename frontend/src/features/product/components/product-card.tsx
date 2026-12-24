import { useState } from "react";
import { FaHeart, FaRegHeart } from "react-icons/fa6";
import { Link } from "react-router-dom";

import type { StoreProduct } from "@opencart/shared";
import { formatCents } from "@opencart/shared";

import { Star, Tag } from "@/components/common/icons";
import { ProductArt } from "@/features/product/components/product-art";
import { toast } from "@/lib/toast";
import { useCart } from "@/stores/cart-store";
import { isWishlisted, toggleWishlist } from "@/stores/wishlist-store";
import { cn } from "@/utils/cn";

export function ProductCard({
  product,
  priority = false,
}: {
  product: StoreProduct;
  priority?: boolean;
}) {
  const { add } = useCart();
  const [saved, setSaved] = useState(() => isWishlisted(product.id));
  const soldOut = product.stock <= 0;
  const compareAt = product.compareAtCents ?? null;
  const priceDirection =
    compareAt === null
      ? "flat"
      : product.priceCents < compareAt
        ? "down"
        : product.priceCents > compareAt
          ? "up"
          : "flat";
  const discount = compareAt
    ? Math.max(Math.round((1 - product.priceCents / compareAt) * 100), 0)
    : 0;
  return (
    <article className="group shadow-soft hover:shadow-lift border-line bg-surface relative flex h-full flex-col rounded-[30px] border p-2.5 transition-shadow duration-300">
      {" "}
      <div className="bg-paper-deep relative aspect-[6/5] overflow-hidden rounded-[22px]">
        {" "}
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            srcSet={product.imageSrcSet ?? undefined}
            sizes="(min-width: 1280px) 300px, (min-width: 768px) 33vw, 50vw"
            alt={product.name}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
          />
        ) : (
          <ProductArt
            slug={product.category?.slug}
            name={product.name}
            className="h-full w-full transition-transform duration-700 group-hover:scale-[1.04]"
          />
        )}{" "}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5">
          {" "}
          {discount > 0 && !soldOut ? (
            <span className="bg-accent/70 rounded-full border border-white/30 px-2.5 py-1 text-[10px] font-semibold tracking-[0.1em] text-white uppercase shadow-[0_4px_14px_-8px_rgba(16,20,30,0.5)] backdrop-blur-md">
              {" "}
              −{discount}%{" "}
            </span>
          ) : null}{" "}
          {soldOut ? (
            <span className="bg-danger/70 rounded-full border border-white/30 px-2.5 py-1 text-[10px] font-semibold tracking-[0.1em] text-white uppercase shadow-[0_4px_14px_-8px_rgba(16,20,30,0.5)] backdrop-blur-md">
              {" "}
              Sold out{" "}
            </span>
          ) : product.stock <= 8 ? (
            <span className="bg-gold/80 rounded-full border border-white/30 px-2.5 py-1 text-[10px] font-medium tracking-[0.1em] text-white uppercase shadow-[0_4px_14px_-8px_rgba(16,20,30,0.5)] backdrop-blur-md">
              {" "}
              Only {product.stock} left{" "}
            </span>
          ) : null}{" "}
        </div>{" "}
        <Link
          to={`/product/${product.slug}`}
          className="focus-visible:ring-ink/40 absolute inset-0 z-10 rounded-[22px] focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
          aria-label={product.name}
        />{" "}
      </div>{" "}
      <div className="flex flex-1 flex-col px-3 pt-4 pb-1">
        {" "}
        <h3 className="text-ink line-clamp-2 min-h-[2.3em] text-[20px] leading-[1.15] font-semibold tracking-[-0.015em]">
          {" "}
          {product.name}{" "}
        </h3>{" "}
        <p className="text-subtle mt-1.5 text-[13px]">
          {product.category?.name ?? "OpenCart"}
        </p>{" "}
        <div className="text-ink-soft mt-4 flex items-center gap-3 overflow-hidden text-[12.5px] whitespace-nowrap">
          {" "}
          <span
            className={cn(
              "inline-flex min-w-0 items-center gap-1.5",
              priceDirection === "down" && "text-success",
              priceDirection === "up" && "text-danger"
            )}
          >
            {" "}
            <Tag
              className={cn(
                "size-4 shrink-0",
                priceDirection === "flat" ? "text-subtle" : "opacity-80"
              )}
            />{" "}
            <span className="truncate">
              from {formatCents(product.priceCents)}
            </span>{" "}
            {compareAt ? (
              <span
                className={cn(
                  "tabular hidden line-through sm:inline",
                  priceDirection === "flat" ? "text-subtle/80" : "text-subtle"
                )}
              >
                {" "}
                {formatCents(compareAt)}{" "}
              </span>
            ) : null}{" "}
          </span>{" "}
          <span className="hidden shrink-0 items-center gap-1.5 sm:inline-flex">
            {" "}
            <Star className="text-gold size-4" />{" "}
            {product.rating.toFixed(1)}{" "}
          </span>{" "}
        </div>{" "}
        <div className="mt-auto flex items-center gap-2.5 pt-5 max-sm:gap-2 max-sm:pt-4">
          {" "}
          <button
            type="button"
            disabled={soldOut}
            onClick={() => {
              add({
                id: product.id,
                slug: product.slug,
                name: product.name,
                priceCents: product.priceCents,
                category: product.category?.name ?? null,
                stock: product.stock,
                imageUrl: product.imageUrl,
                imageSrcSet: product.imageSrcSet,
              });
            }}
            aria-label={`Add ${product.name} to bag`}
            className="btn-primary flex-1 rounded-full py-3 text-[13.5px] font-semibold whitespace-nowrap disabled:pointer-events-none disabled:opacity-50 max-sm:px-2 max-sm:py-2.5 max-sm:text-[12.5px]"
          >
            {" "}
            {soldOut ? "Sold out" : "Add to bag"}{" "}
          </button>{" "}
          <button
            type="button"
            onClick={() => {
              const next = toggleWishlist(product.id);
              setSaved(next);
              if (next) toast.success(`${product.name} saved to favourites`);
              else toast(`${product.name} removed from favourites`);
            }}
            aria-label={
              saved
                ? `Remove ${product.name} from saved items`
                : `Save ${product.name}`
            }
            aria-pressed={saved}
            className={cn(
              "grid size-11 shrink-0 place-items-center rounded-full border transition-colors max-sm:size-10",
              saved
                ? "border-line-strong bg-paper-deep text-ink"
                : "border-line text-subtle hover:border-line-strong hover:text-ink"
            )}
          >
            {saved ? (
              <FaHeart className="size-[15px]" aria-hidden />
            ) : (
              <FaRegHeart className="size-[15px]" aria-hidden />
            )}
          </button>{" "}
        </div>{" "}
      </div>{" "}
    </article>
  );
}
