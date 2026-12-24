import { useEffect, useState } from "react";
import { FaHeart, FaRegHeart } from "react-icons/fa";
import { Link, useParams } from "react-router-dom";

import type { StoreProductDetail } from "@opencart/shared";
import { formatCents } from "@opencart/shared";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";

import {
  ArrowRight,
  Minus,
  Package,
  Plus,
  Rotate,
  Shield,
  Truck,
} from "@/components/common/icons";
import { EXPRESS_SHIPPING_CENTS } from "@/constants/shipping";
import { ProductArt, Stars } from "@/features/product/components/product-art";
import { ProductCard } from "@/features/product/components/product-card";
import { ProductReviews } from "@/features/product/components/product-reviews";
import { useSeo } from "@/hooks/use-seo";
import { useWishlistIds } from "@/hooks/use-wishlist";
import { toast } from "@/lib/toast";
import { api } from "@/services/api-client";
import { useCart } from "@/stores/cart-store";
import { toggleWishlist } from "@/stores/wishlist-store";
import { cn } from "@/utils/cn";
import {
  deliveryWindow,
  readShipping,
  shippingCentsFor,
  writeShipping,
} from "@/utils/shipping";
import { tagTone } from "@/utils/tag-tone";

const PERKS = [
  { icon: Truck, title: "Free shipping" },
  { icon: Rotate, title: "30-day returns" },
  { icon: Shield, title: "Two-year warranty" },
];

const DETAILS = [
  {
    title: "Shipping & delivery",
    body: "Orders placed before 2pm ship the same business day. Standard delivery takes 2–5 business days depending on the PIN code; express arrives in 1–2.",
  },
  {
    title: "Returns & refunds",
    body: "Anything unopened can go back within 30 days. Opened items with a fault are covered for 12 months. Refunds land on the original payment method within five business days.",
  },
  {
    title: "What’s in the box",
    body: "The device, a braided USB-C cable, the quick-start card and a two-year warranty note. No plastic filler.",
  },
];

export function ProductPage() {
  const { slug = "" } = useParams();
  const { add, openBag } = useCart();
  const [qty, setQty] = useState(1);
  const [shippingMethod, setShippingMethod] = useState(readShipping);
  const [activeTab, setActiveTab] = useState("Description");
  const [showSticky, setShowSticky] = useState(false);
  const wishlist = useWishlistIds();

  const {
    data: product,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["store", "product", slug],
    queryFn: () => api.get<StoreProductDetail>(`/api/store/products/${slug}`),
    enabled: Boolean(slug),
  });

  useSeo({
    title: product?.seoTitle || product?.name || "Product",
    description: product?.seoDescription || product?.description || undefined,
    path: `/product/${slug}`,
    image: product?.imageUrl,
    type: "product",
    jsonLd: product
      ? {
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name,
          sku: product.sku,
          description: product.seoDescription || product.description,
          image: product.imageUrl ? [product.imageUrl] : undefined,
          category: product.category?.name,
          offers: {
            "@type": "Offer",
            price: (product.priceCents / 100).toFixed(2),
            priceCurrency: "INR",
            availability:
              product.stock > 0
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock",
            url: `${window.location.origin}/product/${product.slug}`,
          },
        }
      : undefined,
  });

  useEffect(() => {
    const onScroll = () => setShowSticky(window.scrollY > 520);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setQty(1);
    setActiveTab("Description");
  }, [slug]);

  if (isLoading) {
    return (
      <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-14 lg:grid-cols-2">
        <div className="bg-paper-deep aspect-square animate-pulse rounded-[30px]" />
        <div className="space-y-4">
          <div className="bg-paper-deep h-3 w-24 rounded" />
          <div className="bg-paper-deep h-10 w-3/4 rounded" />
          <div className="bg-paper-deep h-3 w-full rounded" />
          <div className="bg-paper-deep h-3 w-5/6 rounded" />
          <div className="bg-paper-deep h-12 w-2/3 rounded-full" />
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="mx-auto max-w-[560px] px-5 py-24 text-center">
        <p className="display text-[34px]">We couldn’t find that piece</p>
        <p className="text-muted mt-2 text-[13px]">
          It may have sold out or moved. The rest of the catalogue is still
          here.
        </p>
        <Link
          to="/shop"
          className="btn-primary mt-6 inline-flex h-10 items-center rounded-full px-5 text-[12.5px] font-medium"
        >
          Back to the shop
        </Link>
      </div>
    );
  }

  const soldOut = product.stock <= 0;
  const discount =
    product.compareAtCents && product.compareAtCents > product.priceCents
      ? Math.round((1 - product.priceCents / product.compareAtCents) * 100)
      : 0;
  const maxQty = Math.max(1, Math.min(product.stock, 10));

  const saved = wishlist.includes(product.id);
  const shippingCents = shippingCentsFor(
    shippingMethod,
    product.priceCents * qty
  );
  const TABS = [
    { label: "Description", body: product.description },
    ...DETAILS.map((detail) => ({ label: detail.title, body: detail.body })),
  ];

  const line = {
    id: product.id,
    slug: product.slug,
    name: product.name,
    priceCents: product.priceCents,
    category: product.category?.name ?? null,
    stock: product.stock,
    imageUrl: product.imageUrl,
    imageSrcSet: product.imageSrcSet,
  };

  const addToBag = () => {
    add(line, qty);
    openBag();
  };

  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-24">
      <nav
        className="text-subtle flex flex-wrap items-center gap-1.5 py-6 text-[11.5px]"
        aria-label="Breadcrumb"
      >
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
            <Link
              to={`/shop/${product.category.slug}`}
              className="hover:text-ink"
            >
              {product.category.name}
            </Link>
          </>
        ) : null}
        <span>/</span>
        <span className="text-ink-soft">{product.name}</span>
      </nav>

      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.94fr)] lg:gap-14">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          <div className="border-line bg-paper-deep/60 shadow-soft rounded-[26px] border p-3 sm:p-4 lg:sticky lg:top-24">
            <div className="bg-paper relative overflow-hidden rounded-[18px]">
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  srcSet={product.imageSrcSet ?? undefined}
                  sizes="(min-width: 1024px) 520px, 100vw"
                  alt={product.name}
                  className="aspect-[4/5] w-full object-cover sm:aspect-square"
                />
              ) : (
                <ProductArt
                  slug={product.category?.slug}
                  name={product.name}
                  className="aspect-[4/5] w-full sm:aspect-square"
                  glyphClassName="size-[38%]"
                  showChip={false}
                />
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 px-1 pb-1">
              {product.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-[10px] font-medium tracking-[0.12em] uppercase",
                    tagTone(`${tag}-${product.id}`)
                  )}
                >
                  {tag}
                </span>
              ))}
              <span className="text-subtle tabular ml-auto text-[11px]">
                SKU {product.sku}
              </span>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="flex items-start justify-between gap-4">
            <h1 className="display max-w-[420px] text-[clamp(28px,3.2vw,40px)] leading-[1.05] tracking-[-0.02em] uppercase">
              {product.name}
            </h1>
            <span className="bg-paper-deep text-ink-soft mt-1.5 shrink-0 rounded-[6px] px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.1em] uppercase">
              {soldOut
                ? "Sold out"
                : discount > 0
                  ? `Save ${discount}%`
                  : product.stock <= 8
                    ? "Low stock"
                    : "In stock"}
            </span>
          </div>

          <div className="text-muted mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-[12.5px]">
            <Link
              to={`/shop/${product.category?.slug ?? ""}`}
              className="hover:text-ink transition-colors"
            >
              {product.category?.name ?? "OpenCart"}
            </Link>
            <span className="text-line-strong">|</span>
            <span className="text-subtle">
              {soldOut ? "Out of stock" : `${product.stock} in stock`}
            </span>
            <span className="text-line-strong">|</span>
            <span className="inline-flex items-center gap-2">
              <Stars rating={product.rating} />
            </span>
          </div>

          <div className="mt-5 flex flex-wrap items-end gap-x-3 gap-y-1">
            <p className="tabular text-[34px] leading-none font-semibold tracking-[-0.03em]">
              {formatCents(product.priceCents)}
            </p>
            {product.compareAtCents &&
            product.compareAtCents > product.priceCents ? (
              <p className="text-subtle tabular pb-0.5 text-[15px] line-through">
                {formatCents(product.compareAtCents)}
              </p>
            ) : null}
            <span className="text-subtle pb-1.5 text-[11.5px]">
              incl. GST ·{" "}
              {shippingCents === 0
                ? "free delivery"
                : `${formatCents(shippingCents)} delivery`}
            </span>
          </div>

          <div className="border-line bg-paper-deep/70 mt-4 flex flex-wrap items-center gap-2 rounded-[5px] border px-3 py-2 text-[12px]">
            <span
              className={cn(
                "size-1.5 rounded-full",
                soldOut
                  ? "bg-danger"
                  : product.stock <= 8
                    ? "bg-gold"
                    : "bg-success"
              )}
            />
            <span className="text-ink-soft">
              {soldOut
                ? "This piece is sold out — check back soon"
                : product.stock <= 8
                  ? `Only ${product.stock} left — restocks are weekly`
                  : `Order today for ${deliveryWindow(undefined, shippingMethod).label}`}
            </span>
          </div>

          <p className="text-muted mt-4 text-[10.5px] font-semibold tracking-[0.18em] uppercase">
            Amount & delivery
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-4">
            <div className="border-line bg-surface flex h-11 items-center rounded-full border">
              <button
                type="button"
                onClick={() => setQty((value) => Math.max(1, value - 1))}
                className="text-muted hover:text-ink grid size-10 place-items-center transition-colors"
                aria-label="Decrease quantity"
              >
                <Minus className="size-3.5" />
              </button>
              <span className="tabular w-7 text-center text-[13.5px] font-medium">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((value) => Math.min(maxQty, value + 1))}
                className="text-muted hover:text-ink grid size-10 place-items-center transition-colors"
                aria-label="Increase quantity"
              >
                <Plus className="size-3.5" />
              </button>
            </div>
            <p className="text-subtle tabular text-[11.5px]">
              Current stock: {product.stock}
            </p>
          </div>

          <div className="mt-3 space-y-1">
            {[
              {
                id: "standard" as const,
                label:
                  shippingCents === 0
                    ? "Standard delivery · free"
                    : `Standard delivery · ${formatCents(shippingCents)}`,
                note: deliveryWindow(undefined, "standard").label,
              },
              {
                id: "express" as const,
                label: `Express delivery · ${formatCents(EXPRESS_SHIPPING_CENTS)}`,
                note: deliveryWindow(undefined, "express").label,
              },
            ].map((option) => {
              const selected = shippingMethod === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    setShippingMethod(option.id);
                    writeShipping(option.id);
                  }}
                  aria-pressed={selected}
                  className="flex w-full items-center gap-3 rounded-[10px] px-1 py-2 text-left"
                >
                  <span
                    className={cn(
                      "grid size-4 shrink-0 place-items-center rounded-full border transition-colors",
                      selected ? "border-ink" : "border-line-strong"
                    )}
                  >
                    {selected ? (
                      <span className="bg-ink size-2 rounded-full" />
                    ) : null}
                  </span>
                  <span className="text-[13px]">{option.label}</span>
                  <span className="text-subtle ml-auto text-[11.5px]">
                    {option.note}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={soldOut}
            onClick={addToBag}
            className="btn-primary mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full text-[13.5px] font-medium disabled:cursor-not-allowed disabled:opacity-50"
          >
            {soldOut ? "Sold out" : "Add to bag"}
          </button>

          <button
            type="button"
            onClick={() => {
              const next = toggleWishlist(product.id);
              if (next) toast.success(`${product.name} saved to favourites`);
              else toast(`${product.name} removed from favourites`);
            }}
            aria-pressed={saved}
            className="border-line hover:border-line-strong text-ink mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-full border text-[12.5px] font-medium transition-colors"
          >
            {saved ? "Saved to favourites" : "Favourite"}
            {saved ? (
              <FaHeart className="size-[13px]" />
            ) : (
              <FaRegHeart className="size-[13px]" />
            )}
          </button>

          <div className="border-line-strong mt-6 border-t border-dashed pt-4">
            <div
              className="text-subtle flex flex-wrap items-center gap-5 text-[12px]"
              role="tablist"
              aria-label="Product information"
            >
              {TABS.map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.label}
                  onClick={() => setActiveTab(tab.label)}
                  className={cn(
                    "relative pb-2.5 transition-colors",
                    activeTab === tab.label
                      ? "text-ink font-medium"
                      : "hover:text-ink"
                  )}
                >
                  {tab.label}
                  {activeTab === tab.label ? (
                    <span className="bg-ink absolute inset-x-0 -bottom-px h-px" />
                  ) : null}
                </button>
              ))}
            </div>
            <p className="text-muted mt-4 text-[12.5px] leading-relaxed">
              {TABS.find((tab) => tab.label === activeTab)?.body}
            </p>
          </div>

          <div className="border-line-strong mt-5 border-t border-dashed pt-4">
            <div className="grid grid-cols-3 gap-2.5">
              {PERKS.map((perk) => {
                const Icon = perk.icon;
                return (
                  <div
                    key={perk.title}
                    className="border-line bg-surface flex flex-col items-center justify-center gap-2 rounded-[14px] border px-2 py-4 text-center"
                  >
                    <Icon className="text-ink-soft size-4" />
                    <p className="text-[11.5px] font-medium">{perk.title}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-line-strong text-muted mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-dashed pt-4 text-[11px]">
            <span className="flex items-center gap-1.5">
              <Package className="size-3.5" /> Sold and shipped by OpenCart
            </span>
            <span className="flex items-center gap-1.5">
              <Truck className="size-3.5" /> Dispatched within 24 hours
            </span>
          </div>
        </motion.div>
      </div>

      <ProductReviews slug={slug} productId={product.id} />

      {product.related.length > 0 ? (
        <section className="mt-24">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-subtle text-[10.5px] font-semibold tracking-[0.18em] uppercase">
                Pairs well with
              </p>
              <h2 className="display mt-2 text-[clamp(26px,3vw,36px)]">
                More in {product.category?.name ?? "the shop"}
              </h2>
            </div>
            <Link
              to={`/shop/${product.category?.slug ?? ""}`}
              className="text-ink-soft hover:text-ink hidden items-center gap-1.5 text-[12.5px] font-medium sm:inline-flex"
            >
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

      {showSticky && !soldOut ? (
        <div className="border-line bg-paper/95 fixed inset-x-0 bottom-0 z-30 border-t px-4 py-3 backdrop-blur-xl lg:hidden">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-medium">{product.name}</p>
              <p className="tabular text-[12px] font-semibold">
                {formatCents(product.priceCents)}
              </p>
            </div>
            <button
              type="button"
              onClick={addToBag}
              className="btn-primary inline-flex h-11 shrink-0 items-center rounded-full px-5 text-[12.5px] font-medium"
            >
              Add to bag
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
