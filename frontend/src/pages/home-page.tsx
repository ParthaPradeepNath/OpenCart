import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import type { StoreCatalog } from "@opencart/shared";
import { useQuery } from "@tanstack/react-query";
import { BorderBeam } from "border-beam";

import { ArrowRight, HeartOutline, Sparkle } from "@/components/common/icons";
import { useTheme } from "@/components/common/theme-provider";
import { HeroShowcase } from "@/features/home/components/hero-showcase";
import { toneFor } from "@/features/product/components/product-art";
import { ProductCard } from "@/features/product/components/product-card";
import { useSeo } from "@/hooks/use-seo";
import { useWishlistIds } from "@/hooks/use-wishlist";
import { api } from "@/services/api-client";
import { cn } from "@/utils/cn";
import { categoryCover } from "@/utils/media";

function Hero({ catalog }: { catalog?: StoreCatalog }) {
  const { resolvedTheme } = useTheme();

  return (
    <section className="relative overflow-hidden">
      {" "}
      <div className="relative mx-auto grid max-w-[1240px] items-center gap-10 px-5 pt-8 pb-12 lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)] lg:gap-6 lg:pt-4 lg:pb-14">
        {" "}
        <div className="animate-rise max-w-[560px] lg:mb-12">
          {" "}
          <BorderBeam
            size="sm"
            colorVariant="ocean"
            theme={resolvedTheme === "dark" ? "dark" : "light"}
            duration={5}
            strength={0.9}
            className="w-fit"
          >
            <span className="border-line bg-surface text-muted inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10.5px] font-medium tracking-[0.16em] uppercase">
              <Sparkle className="text-accent size-3.5" />
              New season · 2026
            </span>
          </BorderBeam>{" "}
          <h1 className="display text-ink mt-6 text-[clamp(44px,5.6vw,74px)] leading-[0.95]">
            {" "}
            Objects for a <br /> better{" "}
            <em className="text-accent italic">everyday.</em>{" "}
          </h1>{" "}
          <p className="text-muted mt-6 max-w-[430px] text-[15px] leading-relaxed">
            {" "}
            A tightly edited catalogue of audio, computing and home essentials —
            chosen for how they hold up in real rooms, not how they read on a
            spec sheet.{" "}
          </p>{" "}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {" "}
            <Link
              to="/shop"
              className="btn-primary inline-flex h-12 items-center rounded-full px-6 text-[13.5px] font-medium"
            >
              {" "}
              Browse the catalogue
            </Link>{" "}
            <a
              href="#favorites"
              className="btn-secondary text-ink inline-flex h-12 items-center rounded-full px-6 text-[13.5px] font-medium"
            >
              {" "}
              View favorites{" "}
            </a>{" "}
          </div>{" "}
          <dl className="border-line-strong mt-10 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-dashed pt-6">
            {" "}
            {[
              { value: "4.8/5", label: "Average rating" },
              { value: `${catalog?.total ?? "40"}+`, label: "Products listed" },
              { value: "12k+", label: "Orders delivered" },
            ].map((stat) => (
              <div key={stat.label}>
                {" "}
                <dt className="tabular text-[20px] font-semibold tracking-[-0.02em]">
                  {stat.value}
                </dt>{" "}
                <dd className="text-subtle mt-0.5 text-[11px] tracking-[0.12em] uppercase">
                  {stat.label}
                </dd>{" "}
              </div>
            ))}{" "}
          </dl>{" "}
        </div>{" "}
        <div
          className="animate-rise max-lg:-mx-5"
          style={{ animationDelay: "120ms" }}
        >
          {" "}
          <div className="lg:-mr-5 xl:-mr-[calc((100vw-1240px)/2+20px)]">
            {" "}
            <HeroShowcase products={catalog?.products} />{" "}
          </div>{" "}
        </div>{" "}
      </div>{" "}
    </section>
  );
}
function Categories({ catalog }: { catalog?: StoreCatalog }) {
  return (
    <section
      id="categories"
      className="mx-auto max-w-[1240px] scroll-mt-28 px-5 py-20"
    >
      {" "}
      <div className="flex flex-wrap items-end justify-between gap-4">
        {" "}
        <div>
          {" "}
          <p className="text-subtle text-[10.5px] font-semibold tracking-[0.18em] uppercase">
            Departments
          </p>{" "}
          <h2 className="display mt-2 text-[clamp(30px,3.6vw,44px)] leading-tight">
            Shop by category
          </h2>{" "}
        </div>{" "}
        <Link
          to="/shop"
          className="border-line-strong hover:bg-surface inline-flex h-10 items-center rounded-full border px-4 text-[12.5px] font-medium transition-colors"
        >
          {" "}
          All departments{" "}
        </Link>{" "}
      </div>{" "}
      <div className="mt-8 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
        {" "}
        {(catalog?.categories ?? []).map((category, index) => {
          const tone = toneFor(category.slug);
          const Glyph = tone.glyph;
          return (
            <div
              key={category.id}
              className="animate-rise"
              style={{ animationDelay: `${index * 55}ms` }}
            >
              {" "}
              <Link
                to={`/shop/${category.slug}`}
                className="group border-line hover:border-line-strong hover:shadow-soft relative flex h-[186px] flex-col justify-between overflow-hidden rounded-[20px] border p-4 transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1"
                style={{
                  background: `linear-gradient(160deg, ${tone.from}, ${tone.to})`,
                }}
              >
                {" "}
                {(category.imageUrl ?? categoryCover(category.slug)) ? (
                  <img
                    src={
                      (category.imageUrl ??
                        categoryCover(category.slug)) as string
                    }
                    srcSet={category.imageSrcSet ?? undefined}
                    sizes="(min-width: 1280px) 240px, (min-width: 768px) 33vw, 45vw"
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                ) : null}{" "}
                <span className="from-ink/85 via-ink/35 to-ink/5 absolute inset-0 bg-gradient-to-t" />{" "}
                <span className="bg-paper/85 text-ink relative grid size-9 place-items-center rounded-full backdrop-blur-sm">
                  {" "}
                  <Glyph className="size-[17px]" />{" "}
                </span>{" "}
                <span className="relative">
                  {" "}
                  <span className="text-paper block text-[13px] leading-tight font-medium">
                    {category.name}
                  </span>{" "}
                  <span className="text-paper/75 tabular mt-1 block text-[11px]">
                    {category.count} products
                  </span>{" "}
                </span>{" "}
              </Link>{" "}
            </div>
          );
        })}{" "}
      </div>{" "}
    </section>
  );
}
function Featured({
  catalog,
  loading,
}: {
  catalog?: StoreCatalog;
  loading: boolean;
}) {
  const products = (catalog?.products ?? []).slice(0, 8);
  return (
    <section className="mx-auto max-w-[1240px] px-5 pb-20">
      {" "}
      <div className="flex flex-wrap items-end justify-between gap-4">
        {" "}
        <div>
          {" "}
          <p className="text-subtle text-[10.5px] font-semibold tracking-[0.18em] uppercase">
            The edit
          </p>{" "}
          <h2 className="display mt-2 text-[clamp(30px,3.6vw,44px)] leading-tight">
            Trending now
          </h2>{" "}
        </div>{" "}
        <Link
          to="/shop"
          className="border-line-strong hover:bg-surface inline-flex h-10 items-center rounded-full border px-4 text-[12.5px] font-medium transition-colors"
        >
          {" "}
          View all products{" "}
        </Link>{" "}
      </div>{" "}
      <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 xl:grid-cols-4">
        {" "}
        {loading
          ? Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="animate-pulse">
                {" "}
                <div className="bg-paper-deep aspect-[4/5] rounded-[22px]" />{" "}
                <div className="bg-paper-deep mt-4 h-3 w-2/3 rounded" />{" "}
                <div className="bg-paper-deep mt-2 h-3 w-1/3 rounded" />{" "}
              </div>
            ))
          : products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}{" "}
      </div>{" "}
    </section>
  );
}
function Favorites() {
  const savedIds = useWishlistIds();
  const { data } = useQuery({
    queryKey: ["store", "catalog", "favorites"],
    queryFn: () => api.get<StoreCatalog>("/api/store/catalog", { limit: 60 }),
  });
  const byId = new Map(
    (data?.products ?? []).map((product) => [product.id, product])
  );
  const products = savedIds
    .map((id) => byId.get(id))
    .filter((product) => product !== undefined);
  return (
    <section
      id="favorites"
      className="mx-auto max-w-[1240px] scroll-mt-28 px-5 pb-20"
    >
      {" "}
      <div className="flex flex-wrap items-end justify-between gap-4">
        {" "}
        <div>
          {" "}
          <p className="text-subtle text-[10.5px] font-semibold tracking-[0.18em] uppercase">
            Saved for later
          </p>{" "}
          <h2 className="display mt-2 text-[clamp(30px,3.6vw,44px)] leading-tight">
            Favorites
          </h2>{" "}
        </div>{" "}
        {products.length > 0 ? (
          <p className="text-subtle text-[12.5px]">
            {" "}
            {products.length === 1
              ? "1 product saved"
              : `${products.length} products saved`}{" "}
          </p>
        ) : null}{" "}
      </div>{" "}
      {products.length === 0 ? (
        <div className="border-line bg-surface mt-8 rounded-[26px] border px-8 py-14 text-center">
          {" "}
          <HeartOutline className="text-subtle mx-auto size-6" />{" "}
          <p className="text-ink mt-4 text-[14px] font-medium">
            Nothing saved yet
          </p>{" "}
          <Link
            to="/shop"
            className="btn-primary mt-6 inline-flex h-11 items-center rounded-full px-5 text-[12.5px] font-medium"
          >
            {" "}
            Browse the catalogue
          </Link>{" "}
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 xl:grid-cols-4">
          {" "}
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}{" "}
        </div>
      )}{" "}
    </section>
  );
}
function NewArrivals({ catalog }: { catalog?: StoreCatalog }) {
  const products = (catalog?.products ?? []).slice(8, 16);
  const railRef = useRef<HTMLDivElement | null>(null);
  const [railEdges, setRailEdges] = useState({ start: false, end: false });

  const updateRailEdges = () => {
    const rail = railRef.current;
    if (!rail) return;
    setRailEdges({
      start: rail.scrollLeft > 4,
      end: rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 4,
    });
  };

  useEffect(() => {
    updateRailEdges();
    window.addEventListener("resize", updateRailEdges);
    return () => window.removeEventListener("resize", updateRailEdges);
  }, [products.length]);

  if (products.length === 0) return null;
  return (
    <section className="pb-20">
      {" "}
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-end justify-between gap-4 px-5">
        {" "}
        <div>
          {" "}
          <p className="text-subtle text-[10.5px] font-semibold tracking-[0.18em] uppercase">
            Just landed
          </p>{" "}
          <h2 className="display mt-2 text-[clamp(30px,3.6vw,44px)] leading-tight">
            New arrivals
          </h2>{" "}
        </div>{" "}
        <Link
          to="/shop?sort=price-desc"
          aria-label="Sort by price"
          className="border-line text-ink hover:border-line-strong hover:bg-paper-deep grid size-10 place-items-center rounded-full border transition-colors"
        >
          {" "}
          <ArrowRight className="size-4" />{" "}
        </Link>{" "}
      </div>{" "}
      <div
        className="rail-fade relative mx-auto mt-8 max-w-[1240px]"
        style={
          {
            "--rail-fade-left": railEdges.start ? "48px" : "0px",
            "--rail-fade-right": railEdges.end ? "48px" : "0px",
          } as React.CSSProperties
        }
      >
        {" "}
        <div
          ref={railRef}
          onScroll={updateRailEdges}
          className="no-scrollbar flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-2"
        >
          {" "}
          {products.map((product) => (
            <div
              key={product.id}
              className="w-[240px] shrink-0 snap-start sm:w-[268px]"
            >
              {" "}
              <ProductCard product={product} />{" "}
            </div>
          ))}{" "}
        </div>{" "}
        <div
          className={cn(
            "pointer-events-none absolute inset-y-0 left-0 w-14 [mask-image:linear-gradient(to_right,black,transparent)] backdrop-blur-[3px] transition-opacity duration-300",
            railEdges.start ? "opacity-100" : "opacity-0"
          )}
        />{" "}
        <div
          className={cn(
            "pointer-events-none absolute inset-y-0 right-0 w-14 [mask-image:linear-gradient(to_left,black,transparent)] backdrop-blur-[3px] transition-opacity duration-300",
            railEdges.end ? "opacity-100" : "opacity-0"
          )}
        />{" "}
      </div>{" "}
    </section>
  );
}
function BestSellers() {
  const { data } = useQuery({
    queryKey: ["store", "catalog", "best-sellers"],
    queryFn: () =>
      api.get<StoreCatalog>("/api/store/catalog", {
        sort: "best-selling",
        limit: 4,
      }),
  });
  const products = data?.products ?? [];
  if (products.length === 0) return null;
  return (
    <section className="mx-auto max-w-[1240px] px-5 pb-20">
      {" "}
      <div className="flex flex-wrap items-end justify-between gap-4">
        {" "}
        <div>
          {" "}
          <p className="text-subtle text-[10.5px] font-semibold tracking-[0.18em] uppercase">
            Proven
          </p>{" "}
          <h2 className="display mt-2 text-[clamp(30px,3.6vw,44px)] leading-tight">
            Most bought this month
          </h2>{" "}
        </div>{" "}
        <Link
          to="/shop?sort=best-selling"
          className="border-line-strong hover:bg-surface inline-flex h-10 items-center rounded-full border px-4 text-[12.5px] font-medium transition-colors"
        >
          {" "}
          See what else sells{" "}
        </Link>{" "}
      </div>{" "}
      <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-4">
        {" "}
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}{" "}
      </div>{" "}
    </section>
  );
}
export function HomePage() {
  const { data, isLoading } = useQuery({
    queryKey: ["store", "catalog", "home"],
    queryFn: () => api.get<StoreCatalog>("/api/store/catalog", { limit: 24 }),
  });

  useSeo({
    title: "OpenCart — Objects for a better everyday",
    description:
      "A considered catalogue of audio, computing, gaming and home essentials. Free shipping over ₹1,499.",
    path: "/",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "OpenCart",
        url: window.location.origin,
        potentialAction: {
          "@type": "SearchAction",
          target: `${window.location.origin}/shop?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@context": "https://schema.org",
        "@type": "Organization",
        name: "OpenCart",
        url: window.location.origin,
        logo: `${window.location.origin}/icon-512.png`,
      },
    ],
  });
  return (
    <>
      {" "}
      <Hero catalog={data} /> <Categories catalog={data} />{" "}
      <Featured catalog={data} loading={isLoading} /> <BestSellers />{" "}
      <Favorites /> <NewArrivals catalog={data} />{" "}
    </>
  );
}
