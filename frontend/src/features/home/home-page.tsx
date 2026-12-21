import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { useState } from "react";
import { Link } from "react-router-dom";
import type { StoreCatalog } from "@opencart/shared";
import { formatCents } from "@opencart/shared";
import { ArrowRight, ArrowUpRight, Check, Quote, Rotate, Shield, Sparkle, Star, Truck } from "@/components/icons";
import { ProductCard } from "@/components/product-card";
import { ProductArt, toneFor } from "@/components/product-art";
import { api } from "@/lib/api";

const MARQUEE = ["Free shipping over ₹1,499", "30-day returns", "24-hour dispatch", "Secure payments", "GST included"];

const PERKS = [
  { icon: Truck, title: "Dispatched in 24h", copy: "Every order leaves our Bengaluru studio the next working day." },
  { icon: Rotate, title: "30-day returns", copy: "Changed your mind? Send it back, no questions asked." },
  { icon: Shield, title: "Two-year warranty", copy: "Covered against defects for two full years, all categories." },
];

function Hero({ catalog }: { catalog?: StoreCatalog }) {
  const featured = catalog?.products[0];
  const tone = toneFor(featured?.category?.slug);

  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute -left-40 top-[-180px] size-[520px] rounded-full bg-[radial-gradient(circle_at_30%_30%,#d9e5ff,transparent_70%)] blur-2xl" />
      <div className="pointer-events-none absolute -right-32 top-24 size-[420px] rounded-full bg-[radial-gradient(circle_at_60%_40%,#f6e9d2,transparent_70%)] blur-3xl" />

      <div className="relative mx-auto grid max-w-[1240px] items-center gap-12 px-5 pb-16 pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:pt-20">
        <div className="animate-rise">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted">
            <Sparkle className="size-3.5 text-accent" />
            New season · 2026
          </span>

          <h1 className="display mt-6 text-[clamp(46px,6.4vw,82px)] leading-[0.93] text-ink">
            Objects for a
            <br />
            better <em className="italic text-accent">everyday.</em>
          </h1>

          <p className="mt-6 max-w-[430px] text-[15px] leading-relaxed text-muted">
            A tightly edited catalogue of audio, computing and home essentials — chosen for how they feel in the hand, not how they look on a spec sheet.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/shop"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-[13.5px] font-medium text-paper transition-colors hover:bg-ink-soft"
            >
              Shop the collection
              <ArrowRight className="size-4" />
            </Link>
            <a
              href="#categories"
              className="inline-flex h-12 items-center gap-2 rounded-full border border-line-strong px-6 text-[13.5px] font-medium text-ink transition-colors hover:bg-surface"
            >
              Browse categories
            </a>
          </div>

          <dl className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-line pt-6">
            {[
              { value: "4.8/5", label: "Average rating" },
              { value: `${catalog?.total ?? "40"}+`, label: "Products in stock" },
              { value: "12k+", label: "Orders delivered" },
            ].map((stat) => (
              <div key={stat.label}>
                <dt className="text-[20px] font-semibold tracking-[-0.02em] tabular">{stat.value}</dt>
                <dd className="mt-0.5 text-[11px] uppercase tracking-[0.12em] text-subtle">{stat.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative mx-auto w-full max-w-[470px]">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
            className="grain relative overflow-hidden rounded-[34px] border border-line bg-surface p-3 shadow-lift"
          >
            <div className="relative overflow-hidden rounded-[26px]">
              <ProductArt slug={featured?.category?.slug} name={featured?.name ?? "OpenCart"} className="aspect-[4/4.35] w-full" glyphClassName="size-[46%]" showChip={false} />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-ink/55 to-transparent p-5 pt-16 text-paper">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-paper/70">{featured?.category?.name ?? "Featured"}</p>
                  <p className="mt-1 text-[17px] font-medium leading-tight">{featured?.name ?? "The essential edit"}</p>
                </div>
                <p className="text-[17px] font-semibold tabular">{featured ? formatCents(featured.priceCents) : "—"}</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25 }}
            className="animate-float absolute -left-5 bottom-24 hidden w-[188px] rounded-[18px] border border-line bg-surface/95 p-3 shadow-soft backdrop-blur sm:block"
          >
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-full" style={{ background: tone.from }}>
                <Truck className="size-4" style={{ color: tone.swatch }} />
              </span>
              <div>
                <p className="text-[11.5px] font-medium">Free shipping</p>
                <p className="text-[10.5px] text-subtle">on orders over ₹1,499</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="absolute -right-3 top-10 hidden w-[170px] rounded-[18px] border border-line bg-surface/95 p-3.5 shadow-soft backdrop-blur sm:block"
          >
            <div className="flex items-center gap-1 text-gold">
              {[1, 2, 3, 4, 5].map((value) => (
                <Star key={value} className="size-3" />
              ))}
            </div>
            <p className="mt-1.5 text-[11.5px] leading-snug text-ink-soft">“Feels more considered than things twice the price.”</p>
            <p className="mt-2 text-[10px] uppercase tracking-[0.12em] text-subtle">Verified buyer</p>
          </motion.div>
        </div>
      </div>

      <div className="border-y border-line bg-surface/60">
        <div className="mx-auto flex max-w-[1240px] items-center gap-3 overflow-hidden px-5 py-3.5">
          <span className="hidden shrink-0 items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-subtle sm:flex">
            <Check className="size-3.5 text-success" />
            The promise
          </span>
          <div className="relative flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
            <div className="animate-marquee flex w-max items-center gap-10 whitespace-nowrap">
              {[...MARQUEE, ...MARQUEE].map((item, index) => (
                <span key={`${item}-${index}`} className="flex items-center gap-10 text-[11.5px] uppercase tracking-[0.16em] text-muted">
                  {item}
                  <span className="size-1 rounded-full bg-line-strong" />
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Categories({ catalog }: { catalog?: StoreCatalog }) {
  return (
    <section id="categories" className="mx-auto max-w-[1240px] scroll-mt-28 px-5 py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-subtle">Departments</p>
          <h2 className="display mt-2 text-[clamp(30px,3.6vw,44px)] leading-tight">Shop by category</h2>
        </div>
        <Link to="/shop" className="group inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-soft transition-colors hover:text-ink">
          All departments
          <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
        {(catalog?.categories ?? []).map((category, index) => {
          const tone = toneFor(category.slug);
          const Glyph = tone.glyph;
          return (
            <div key={category.id} className="animate-rise" style={{ animationDelay: `${index * 55}ms` }}>
              <Link
                to={`/shop/${category.slug}`}
                className="group flex h-full flex-col justify-between gap-8 rounded-[20px] border border-line p-4 transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-line-strong hover:shadow-soft"
                style={{ background: `linear-gradient(160deg, ${tone.from}, ${tone.to})` }}
              >
                <span className="grid size-10 place-items-center rounded-full bg-white/60 text-ink/70 backdrop-blur-sm">
                  <Glyph className="size-[19px]" />
                </span>
                <span>
                  <span className="block text-[13px] font-medium leading-tight text-ink">{category.name}</span>
                  <span className="mt-1 block text-[11px] text-ink/55 tabular">{category.count} products</span>
                </span>
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Featured({ catalog, loading }: { catalog?: StoreCatalog; loading: boolean }) {
  const products = (catalog?.products ?? []).slice(0, 8);
  return (
    <section className="mx-auto max-w-[1240px] px-5 pb-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-subtle">The edit</p>
          <h2 className="display mt-2 text-[clamp(30px,3.6vw,44px)] leading-tight">Trending now</h2>
        </div>
        <Link to="/shop" className="group inline-flex h-10 items-center gap-2 rounded-full border border-line-strong px-4 text-[12.5px] font-medium transition-colors hover:bg-surface">
          View all products
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 xl:grid-cols-4">
        {loading
          ? Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="animate-pulse">
                <div className="aspect-[4/5] rounded-[22px] bg-paper-deep" />
                <div className="mt-4 h-3 w-2/3 rounded bg-paper-deep" />
                <div className="mt-2 h-3 w-1/3 rounded bg-paper-deep" />
              </div>
            ))
          : products.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>
    </section>
  );
}

function Story() {
  return (
    <section id="story" className="mx-auto max-w-[1240px] scroll-mt-28 px-5 pb-20">
      <div className="grain relative overflow-hidden rounded-[32px] bg-ink px-7 py-12 text-paper sm:px-12 lg:grid lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-12">
        <div className="pointer-events-none absolute -left-24 -top-24 size-[380px] rounded-full bg-[radial-gradient(circle_at_40%_40%,rgba(68,118,255,0.55),transparent_65%)] blur-2xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 size-[360px] rounded-full bg-[radial-gradient(circle_at_50%_50%,rgba(184,137,66,0.4),transparent_65%)] blur-2xl" />

        <div className="relative">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-paper/50">Our approach</p>
          <h2 className="display mt-3 text-[clamp(30px,3.8vw,46px)] leading-[1.04]">
            Chosen once.
            <br />
            Chosen well.
          </h2>
          <p className="mt-5 max-w-[430px] text-[14px] leading-relaxed text-paper/70">
            We stock fewer things, on purpose. Each piece is tested in real rooms, through real weeks — then priced honestly, with GST included and no manufactured urgency.
          </p>

          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            {PERKS.map((perk) => {
              const Icon = perk.icon;
              return (
                <div key={perk.title}>
                  <Icon className="size-5 text-paper/80" />
                  <p className="mt-3 text-[12.5px] font-medium">{perk.title}</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-paper/55">{perk.copy}</p>
                </div>
              );
            })}
          </div>

          <Link to="/shop" className="mt-9 inline-flex h-11 items-center gap-2 rounded-full bg-paper px-5 text-[12.5px] font-medium text-ink transition-transform hover:-translate-y-0.5">
            Explore the catalogue
            <ArrowRight className="size-4" />
          </Link>
        </div>

        <div className="relative mt-10 grid grid-cols-2 gap-3 lg:mt-0">
          <div className="space-y-3">
            <ProductArt slug="computing" name="Studio" className="aspect-[4/5] rounded-[20px]" />
            <div className="rounded-[20px] border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <Quote className="size-5 text-paper/50" />
              <p className="mt-2 text-[11.5px] leading-relaxed text-paper/75">“Arrived in two days, packaged like a gift. The speaker has lived on my desk since.”</p>
              <p className="mt-2.5 text-[10px] uppercase tracking-[0.14em] text-paper/45">Ananya · Bengaluru</p>
            </div>
          </div>
          <div className="mt-9 space-y-3">
            <div className="rounded-[20px] border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <p className="display text-[34px] leading-none">4.8</p>
              <p className="mt-1 text-[10.5px] uppercase tracking-[0.14em] text-paper/50">Average rating</p>
              <div className="mt-2.5 flex gap-0.5 text-gold">
                {[1, 2, 3, 4, 5].map((value) => (
                  <Star key={value} className="size-3" />
                ))}
              </div>
            </div>
            <ProductArt slug="home-living" name="Living" className="aspect-[4/5] rounded-[20px]" />
          </div>
        </div>
      </div>
    </section>
  );
}

function NewArrivals({ catalog }: { catalog?: StoreCatalog }) {
  const products = (catalog?.products ?? []).slice(8, 16);
  if (products.length === 0) return null;
  return (
    <section className="pb-20">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-end justify-between gap-4 px-5">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-subtle">Just landed</p>
          <h2 className="display mt-2 text-[clamp(30px,3.6vw,44px)] leading-tight">New arrivals</h2>
        </div>
        <Link to="/shop?sort=price-desc" className="text-[12.5px] font-medium text-ink-soft hover:text-ink">
          Sort by price →
        </Link>
      </div>

      <div className="no-scrollbar mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-2 lg:mx-auto lg:max-w-[1240px]">
        {products.map((product) => (
          <div key={product.id} className="w-[240px] shrink-0 snap-start sm:w-[268px]">
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </section>
  );
}

function BestSellers() {
  const { data } = useQuery({
    queryKey: ["store", "catalog", "best-sellers"],
    queryFn: () => api.get<StoreCatalog>("/api/store/catalog", { sort: "best-selling", limit: 4 }),
  });

  const products = data?.products ?? [];
  if (products.length === 0) return null;

  return (
    <section className="mx-auto max-w-[1240px] px-5 pb-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-subtle">Proven</p>
          <h2 className="display mt-2 text-[clamp(30px,3.6vw,44px)] leading-tight">Most bought this month</h2>
        </div>
        <Link to="/shop?sort=best-selling" className="group inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-soft transition-colors hover:text-ink">
          See what else sells
          <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}

function Newsletter() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim() || state === "sending") return;
    setState("sending");
    try {
      await api.post<{ ok: boolean }>("/api/store/newsletter", { email: email.trim() });
      setState("done");
      setMessage("You’re on the list. One email a month, nothing else.");
      setEmail("");
    } catch {
      setState("error");
      setMessage("That email didn’t go through. Try again in a moment.");
    }
  };

  return (
    <section id="newsletter" className="mx-auto max-w-[1240px] scroll-mt-28 px-5">
      <div className="relative overflow-hidden rounded-[30px] border border-line bg-surface px-7 py-11 text-center sm:px-12">
        <div className="pointer-events-none absolute inset-x-0 -top-24 mx-auto size-[380px] rounded-full bg-[radial-gradient(circle,rgba(44,107,250,0.16),transparent_65%)] blur-2xl" />
        <p className="relative text-[10.5px] font-semibold uppercase tracking-[0.18em] text-subtle">The long letter</p>
        <h2 className="display relative mt-3 text-[clamp(28px,3.4vw,40px)] leading-tight">First to know, rarely emailed.</h2>
        <p className="relative mx-auto mt-3 max-w-[430px] text-[13px] leading-relaxed text-muted">
          New arrivals, occasional restocks and notes from the studio. One thoughtful email a month — never more.
        </p>
        <form className="relative mx-auto mt-7 flex max-w-[440px] items-center gap-2 rounded-full border border-line bg-paper p-1.5 pl-5" onSubmit={submit}>
          <input
            type="email"
            required
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setState("idle");
            }}
            placeholder="you@email.com"
            className="h-9 min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-subtle"
            aria-label="Email address"
          />
          <button
            type="submit"
            disabled={state === "sending"}
            className="h-9 shrink-0 rounded-full bg-ink px-4 text-[12.5px] font-medium text-paper transition-colors hover:bg-ink-soft disabled:opacity-60"
          >
            {state === "sending" ? "Adding…" : "Subscribe"}
          </button>
        </form>
        <p
          className={
            state === "error"
              ? "relative mt-3 text-[10.5px] text-danger"
              : state === "done"
                ? "relative mt-3 flex items-center justify-center gap-1.5 text-[10.5px] text-success"
                : "relative mt-3 flex items-center justify-center gap-1.5 text-[10.5px] text-subtle"
          }
        >
          {state === "done" || state === "error" ? message : <><Check className="size-3 text-success" /> No spam. Unsubscribe in one click.</>}
        </p>
      </div>
    </section>
  );
}

export function HomePage() {
  const { data, isLoading } = useQuery({ queryKey: ["store", "catalog", "home"], queryFn: () => api.get<StoreCatalog>("/api/store/catalog", { limit: 24 }) });

  return (
    <>
      <Hero catalog={data} />
      <Categories catalog={data} />
      <Featured catalog={data} loading={isLoading} />
      <BestSellers />
      <Story />
      <NewArrivals catalog={data} />
      <Newsletter />
    </>
  );
}

