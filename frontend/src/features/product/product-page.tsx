import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { StoreProductDetail } from "@opencart/shared";
import { formatCents } from "@opencart/shared";
import { ArrowRight, Bag, Check, Minus, Plus, Rotate, Shield, Truck } from "@/components/icons";
import { ProductArt, Stars } from "@/components/product-art";
import { ProductCard } from "@/components/product-card";
import { api } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/cn";

const PERKS = [
  { icon: Truck, title: "Free shipping", copy: "On orders over ₹1,499 · dispatched in 24h" },
  { icon: Rotate, title: "30-day returns", copy: "Unused and boxed, no questions asked" },
  { icon: Shield, title: "2-year warranty", copy: "Covered against manufacturing defects" },
];

export function ProductPage() {
  const { slug = "" } = useParams();
  const { add, openBag } = useCart();
  const [qty, setQty] = useState(1);

  const { data: product, isLoading, isError } = useQuery({
    queryKey: ["store", "product", slug],
    queryFn: () => api.get<StoreProductDetail>(`/api/store/products/${slug}`),
    enabled: Boolean(slug),
  });

  if (isLoading) {
    return (
      <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-14 lg:grid-cols-2">
        <div className="aspect-square animate-pulse rounded-[30px] bg-paper-deep" />
        <div className="space-y-4">
          <div className="h-3 w-24 rounded bg-paper-deep" />
          <div className="h-10 w-3/4 rounded bg-paper-deep" />
          <div className="h-3 w-full rounded bg-paper-deep" />
          <div className="h-3 w-5/6 rounded bg-paper-deep" />
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="mx-auto max-w-[560px] px-5 py-24 text-center">
        <p className="display text-[34px]">We couldn’t find that piece</p>
        <p className="mt-2 text-[13px] text-muted">It may have sold out or moved. The rest of the catalogue is still here.</p>
        <Link to="/shop" className="mt-6 inline-flex h-10 items-center rounded-full bg-ink px-5 text-[12.5px] font-medium text-paper">
          Back to the shop
        </Link>
      </div>
    );
  }

  const soldOut = product.stock <= 0;
  const discount = product.compareAtCents && product.compareAtCents > product.priceCents ? Math.round((1 - product.priceCents / product.compareAtCents) * 100) : 0;

  const addToBag = () => {
    add(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        priceCents: product.priceCents,
        category: product.category?.name ?? null,
        stock: product.stock,
      },
      qty,
    );
    openBag();
  };

  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-24">
      <nav className="flex flex-wrap items-center gap-1.5 py-6 text-[11.5px] text-subtle" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-ink">
          Home
        </Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-ink">
          Shop
        </Link>
        {product.category ? (
          <>
            <span>/</span>
            <Link to={`/shop?category=${product.category.slug}`} className="hover:text-ink">
              {product.category.name}
            </Link>
          </>
        ) : null}
        <span>/</span>
        <span className="text-ink-soft">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="relative">
          <div className="relative overflow-hidden rounded-[30px] shadow-soft">
            <ProductArt slug={product.category?.slug} name={product.name} className="aspect-square w-full" glyphClassName="size-[38%]" showChip={false} />
            <div className="absolute inset-x-5 bottom-5 flex items-center justify-between gap-3">
              <div className="flex gap-2">
                {product.tags.slice(0, 2).map((tag) => (
                  <span key={tag} className="rounded-full bg-white/65 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-ink/70 backdrop-blur">
                    {tag}
                  </span>
                ))}
              </div>
              {discount > 0 && !soldOut ? (
                <span className="rounded-full bg-ink px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-paper">Save {discount}%</span>
              ) : null}
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-subtle">{product.category?.name ?? "OpenCart"}</p>
          <h1 className="display mt-2.5 text-[clamp(34px,4.2vw,50px)] leading-[1.03]">{product.name}</h1>

          <div className="mt-4 flex items-center gap-4">
            <Stars rating={product.rating} />
            <span className="h-3 w-px bg-line-strong" />
            <span className={cn("text-[11.5px]", soldOut ? "text-danger" : product.stock <= 8 ? "text-gold" : "text-success")}>
              {soldOut ? "Sold out" : product.stock <= 8 ? `Only ${product.stock} left` : "In stock, ready to ship"}
            </span>
          </div>

          <div className="mt-6 flex items-end gap-3">
            <p className="text-[30px] font-semibold leading-none tracking-[-0.03em] tabular">{formatCents(product.priceCents)}</p>
            {product.compareAtCents && product.compareAtCents > product.priceCents ? (
              <p className="pb-0.5 text-[15px] text-subtle line-through tabular">{formatCents(product.compareAtCents)}</p>
            ) : null}
            <span className="pb-1 text-[11px] text-subtle">incl. GST</span>
          </div>

          <p className="mt-6 max-w-[480px] text-[13.5px] leading-relaxed text-muted">{product.description}</p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="flex h-12 items-center rounded-full border border-line bg-surface">
              <button type="button" onClick={() => setQty((value) => Math.max(1, value - 1))} className="grid size-11 place-items-center text-muted transition-colors hover:text-ink" aria-label="Decrease quantity">
                <Minus className="size-4" />
              </button>
              <span className="w-8 text-center text-[13.5px] font-medium tabular">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((value) => Math.min(Math.max(product.stock, 1), value + 1))}
                className="grid size-11 place-items-center text-muted transition-colors hover:text-ink"
                aria-label="Increase quantity"
              >
                <Plus className="size-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={soldOut}
              onClick={addToBag}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-accent px-7 text-[13.5px] font-medium text-white shadow-[0_16px_34px_-18px_rgba(44,107,250,0.9)] transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-line-strong disabled:text-muted disabled:shadow-none"
            >
              <Bag className="size-[18px]" />
              {soldOut ? "Sold out" : `Add to bag · ${formatCents(product.priceCents * qty)}`}
            </button>
          </div>

          <div className="mt-8 space-y-3.5 border-t border-line pt-6">
            {PERKS.map((perk) => {
              const Icon = perk.icon;
              return (
                <div key={perk.title} className="flex items-start gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-paper-deep text-ink-soft">
                    <Icon className="size-4" />
                  </span>
                  <div>
                    <p className="text-[12.5px] font-medium">{perk.title}</p>
                    <p className="text-[11.5px] text-subtle">{perk.copy}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 rounded-[16px] border border-line bg-surface p-4">
            <p className="flex items-center gap-2 text-[12px] font-medium">
              <Check className="size-4 text-success" />
              SKU {product.sku ?? ""}
              <span className="ml-auto text-[11px] text-subtle">Sold and shipped by OpenCart</span>
            </p>
          </div>
        </motion.div>
      </div>

      {product.related.length > 0 ? (
        <section className="mt-24">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-subtle">Pairs well with</p>
              <h2 className="display mt-2 text-[clamp(26px,3vw,36px)]">More in {product.category?.name ?? "the shop"}</h2>
            </div>
            <Link to={`/shop?category=${product.category?.slug ?? ""}`} className="hidden items-center gap-1.5 text-[12.5px] font-medium text-ink-soft hover:text-ink sm:inline-flex">
              See all
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <div className="mt-7 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-4">
            {product.related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
