import { useEffect } from "react";
import { Link } from "react-router-dom";

import { formatCents } from "@opencart/shared";
import { AnimatePresence, motion } from "motion/react";

import {
  ArrowRight,
  Bag,
  Minus,
  Plus,
  Truck,
  X,
} from "@/components/common/icons";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FREE_SHIPPING_FROM_CENTS } from "@/constants/shipping";
import { ProductArt } from "@/features/product/components/product-art";
import { useCart } from "@/stores/cart-store";

const FREE_SHIPPING_CENTS = FREE_SHIPPING_FROM_CENTS;
const SPRING = {
  type: "spring",
  stiffness: 340,
  damping: 34,
  mass: 0.9,
} as const;

export function CartDrawer() {
  const { lines, isOpen, closeBag, subtotalCents, setQty, remove, count } =
    useCart();
  const remaining = Math.max(FREE_SHIPPING_CENTS - subtotalCents, 0);
  const progress = Math.min(
    100,
    Math.round((subtotalCents / FREE_SHIPPING_CENTS) * 100)
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeBag();
    };
    window.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, closeBag]);

  return (
    <AnimatePresence>
      {isOpen ? (
        <div className="fixed inset-0 z-50">
          <motion.div
            className="bg-ink/25 absolute inset-0 backdrop-blur-[2px]"
            onClick={closeBag}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
          <motion.aside
            className="border-line bg-surface shadow-lift absolute inset-y-4 right-4 flex w-[calc(100vw-2rem)] max-w-[440px] flex-col overflow-hidden rounded-[24px] border outline-none"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={SPRING}
            role="dialog"
            aria-modal="true"
            aria-label="Your bag"
          >
            <div className="border-line-strong flex items-center justify-between border-b border-dashed px-6 py-4 pr-16">
              <div>
                <p className="text-subtle text-[10.5px] font-semibold tracking-[0.18em] uppercase">
                  Your bag
                </p>
                <p className="mt-1 text-[19px] font-semibold tracking-[-0.02em]">
                  {count} {count === 1 ? "item" : "items"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closeBag}
              aria-label="Close bag"
              className="border-line text-muted hover:bg-paper-deep hover:text-ink absolute top-4 right-4 grid size-9 place-items-center rounded-full border transition-colors"
            >
              <X className="size-[18px]" />
            </button>

            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
                <span className="bg-paper-deep text-muted grid size-14 place-items-center rounded-full">
                  <Bag className="size-6" />
                </span>
                <div>
                  <p className="text-[15px] font-medium">Your bag is empty</p>
                  <p className="text-muted mt-1 text-[12.5px]">
                    A few good things are waiting in the catalogue.
                  </p>
                </div>
                <Link
                  to="/shop"
                  onClick={closeBag}
                  className="btn-primary mt-1 inline-flex h-10 items-center gap-2 rounded-full px-5 text-[12.5px] font-medium"
                >
                  Browse the shop <ArrowRight className="size-4" />
                </Link>
              </div>
            ) : (
              <>
                <div className="border-line-strong border-b border-dashed px-6 py-4">
                  <div className="text-muted flex items-center gap-2 text-[11.5px]">
                    <Truck className="text-accent size-4" />
                    {remaining === 0
                      ? "Free shipping unlocked"
                      : `${formatCents(remaining)} away from free shipping`}
                  </div>
                  <div className="bg-paper-deep mt-2 h-1.5 overflow-hidden rounded-full">
                    <motion.div
                      className="bg-accent h-full rounded-full"
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.5, ease: "easeOut" }}
                    />
                  </div>
                </div>

                <ScrollArea className="min-h-0 flex-1">
                  <div className="px-6 py-5">
                    <ul className="space-y-4">
                      {lines.map((line) => (
                        <li key={line.id} className="flex gap-3.5">
                          <Link
                            to={`/product/${line.slug}`}
                            onClick={closeBag}
                            className="shrink-0"
                          >
                            {line.imageUrl ? (
                              <img
                                src={line.imageUrl}
                                srcSet={line.imageSrcSet ?? undefined}
                                sizes="74px"
                                alt={line.name}
                                className="size-[74px] rounded-[14px] object-cover"
                              />
                            ) : (
                              <ProductArt
                                slug={line.category
                                  ?.toLowerCase()
                                  .replace(/ & /g, "-")
                                  .replace(/ /g, "-")}
                                name={line.name}
                                className="size-[74px] rounded-[14px]"
                                showChip={false}
                              />
                            )}
                          </Link>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="truncate text-[13px] font-medium">
                                  {line.name}
                                </p>
                                <p className="text-subtle mt-0.5 text-[11px]">
                                  {line.category ?? "OpenCart"}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => remove(line.id)}
                                aria-label={`Remove ${line.name}`}
                                className="text-subtle hover:text-danger transition-colors"
                              >
                                <X className="size-3.5" />
                              </button>
                            </div>
                            <div className="mt-2.5 flex items-center justify-between">
                              <div className="border-line flex items-center rounded-full border">
                                <button
                                  type="button"
                                  onClick={() => setQty(line.id, line.qty - 1)}
                                  className="text-muted hover:text-ink grid size-7 place-items-center"
                                  aria-label="Decrease quantity"
                                >
                                  <Minus className="size-3.5" />
                                </button>
                                <span className="tabular w-6 text-center text-[12px] font-medium">
                                  {line.qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setQty(line.id, line.qty + 1)}
                                  className="text-muted hover:text-ink grid size-7 place-items-center"
                                  aria-label="Increase quantity"
                                >
                                  <Plus className="size-3.5" />
                                </button>
                              </div>
                              <p className="tabular text-[13px] font-medium">
                                {formatCents(line.priceCents * line.qty)}
                              </p>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </ScrollArea>

                <div className="border-line-strong border-t border-dashed px-6 py-4">
                  <div className="text-muted flex items-center justify-between text-[13px]">
                    <span>Subtotal</span>
                    <span className="text-ink tabular text-[15px] font-semibold">
                      {formatCents(subtotalCents)}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <Link
                      to="/cart"
                      onClick={closeBag}
                      className="btn-secondary text-ink flex h-11 flex-1 items-center justify-center rounded-full text-[12.5px] font-medium"
                    >
                      View full bag
                    </Link>
                    <Link
                      to="/checkout"
                      onClick={closeBag}
                      className="btn-primary flex h-11 flex-1 items-center justify-center gap-2 rounded-full text-[12.5px] font-medium"
                    >
                      Checkout <ArrowRight className="size-4" />
                    </Link>
                  </div>
                </div>
              </>
            )}
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
