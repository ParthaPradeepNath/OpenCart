import { useMemo } from "react";

import type { StoreProduct } from "@opencart/shared";
import { formatCents } from "@opencart/shared";

import {
  HeroStage,
  type ShowcaseItem,
} from "@/features/home/components/hero-stage";
import { toneFor } from "@/features/product/components/product-art";

const PLACEHOLDERS: Array<{
  name: string;
  slug: string;
  category: string;
  price: number;
  rating: number;
}> = [
  {
    name: "Arc One Speaker",
    slug: "audio",
    category: "Audio",
    price: 899000,
    rating: 4.8,
  },
  {
    name: "Atlas Mechanical",
    slug: "computing",
    category: "Computing",
    price: 1249000,
    rating: 4.7,
  },
  {
    name: "Lumen Desk Lamp",
    slug: "home-living",
    category: "Home",
    price: 459000,
    rating: 4.9,
  },
  {
    name: "Pulse Watch S2",
    slug: "wearables",
    category: "Wearables",
    price: 2199000,
    rating: 4.6,
  },
  {
    name: "Nova Gamepad",
    slug: "gaming",
    category: "Gaming",
    price: 679000,
    rating: 4.7,
  },
  {
    name: "Field Headphones",
    slug: "audio",
    category: "Audio",
    price: 1599000,
    rating: 4.9,
  },
  {
    name: "Slate Phone Mini",
    slug: "phones-tablets",
    category: "Phones",
    price: 6499000,
    rating: 4.8,
  },
  {
    name: "Studio Laptop Air",
    slug: "computing",
    category: "Computing",
    price: 9899000,
    rating: 4.8,
  },
  {
    name: "Halo Pendant Light",
    slug: "home-living",
    category: "Home",
    price: 1249000,
    rating: 4.7,
  },
];

function useFallbackProducts(): StoreProduct[] {
  return useMemo(
    () =>
      PLACEHOLDERS.map((item, index) => ({
        id: `placeholder-${index}`,
        sku: `PLACE-${index}`,
        name: item.name,
        slug: item.name.toLowerCase().replace(/\s+/g, "-"),
        description: "",
        priceCents: item.price,
        compareAtCents: null,
        stock: 12,
        rating: item.rating,
        tags: [],
        imageKey: null,
        imageUrl: null,
        imageSrcSet: null,
        seoTitle: null,
        seoDescription: null,
        category: { name: item.category, slug: item.slug },
      })),
    []
  );
}

export function HeroShowcase({ products }: { products?: StoreProduct[] }) {
  const fallback = useFallbackProducts();
  const pool = products && products.length > 0 ? products : fallback;

  const items = useMemo<ShowcaseItem[]>(() => {
    const withImages = pool.filter((product) => product.imageUrl);
    const ordered = withImages.length >= 9 ? withImages : pool;

    return ordered.slice(0, 18).map((product) => {
      const tone = toneFor(product.category?.slug);
      return {
        id: product.id,
        name: product.name,
        price: formatCents(product.priceCents),
        href: `/product/${product.slug}`,
        imageUrl: product.imageUrl ?? null,
        imageSrcSet: product.imageSrcSet ?? null,
        tone: { from: tone.from, to: tone.to },
      };
    });
  }, [pool]);

  return (
    <div
      className="relative h-[540px] w-full sm:h-[640px] lg:h-[780px]"
      role="region"
      aria-label="Featured products"
    >
      <HeroStage items={items} className="h-full w-full" />
    </div>
  );
}
