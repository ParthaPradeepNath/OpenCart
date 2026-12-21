import { AnimatePresence, motion } from "motion/react";
import { Link } from "react-router-dom";
import { formatCents } from "@opencart/shared";
import { ArrowRight, Bag, Minus, Plus, Truck, X } from "@/components/icons";
import { ProductArt } from "@/components/product-art";
import { useCart } from "@/lib/cart";
import { FREE_SHIPPING_FROM_CENTS } from "@/lib/shopping";

const FREE_SHIPPING_CENTS = FREE_SHIPPING_FROM_CENTS;

export function CartDrawer() {
  const { lines, isOpen, closeBag, subtotalCents, setQty, remove, count } = useCart();
  const remaining = Math.max(FREE_SHIPPING_CENTS - subtotalCents, 0);
  const progress = Math.min(100, Math.round((subtotalCents / FREE_SHIPPING_CENTS) * 100));

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div className="fixed inset-0 z-50 flex justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="absolute inset-0 bg-ink/25 backdrop-blur-[2px]" onClick={closeBag} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />

          <motion.aside
            className="relative flex h-full w-full max-w-[430px] flex-col border-l border-line bg-surface shadow-lift"
            initial={{ x: 48, opacity: 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 48, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            role="dialog"
            aria-label="Your bag"
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-5">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-subtle">Your bag</p>
                <p className="mt-1 text-[17px] font-medium">
                  {count} {count === 1 ? "item" : "items"}
                </p>
              </div>
              <button type="button" onClick={closeBag} className="grid size-9 place-items-center rounded-full text-ink transition-colors hover:bg-paper-deep" aria-label="Close bag">
                <X className="size-[18px]" />
              </button>
            </div>

            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
                <span className="grid size-14 place-items-center rounded-full bg-paper-deep text-muted">
                  <Bag className="size-6" />
                </span>
                <div>
                  <p className="text-[15px] font-medium">Your bag is empty</p>
                  <p className="mt-1 text-[12.5px] text-muted">A few good things are waiting in the catalogue.</p>
                </div>
                <Link
                  to="/shop"
                  onClick={closeBag}
                  className="mt-1 inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-[12.5px] font-medium text-paper transition-colors hover:bg-ink-soft"
                >
                  Browse the shop
                  <ArrowRight className="size-4" />
                </Link>
              </div>
            ) : (
              <>
                <div className="border-b border-line px-6 py-4">
                  <div className="flex items-center gap-2 text-[11.5px] text-muted">
                    <Truck className="size-4 text-accent" />
                    {remaining === 0 ? "Free shipping unlocked" : `${formatCents(remaining)} away from free shipping`}
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-deep">
                    <motion.div className="h-full rounded-full bg-accent" animate={{ width: `${progress}%` }} transition={{ duration: 0.5, ease: "easeOut" }} />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-6 py-4">
                  <ul className="space-y-4">
                    {lines.map((line) => (
                      <li key={line.id} className="flex gap-3.5">
                        <Link to={`/product/${line.slug}`} onClick={closeBag} className="shrink-0">
                          <ProductArt slug={line.category?.toLowerCase().replace(/ & /g, "-").replace(/ /g, "-")} name={line.name} className="size-[74px] rounded-[14px]" showChip={false} />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-medium">{line.name}</p>
                              <p className="mt-0.5 text-[11px] text-subtle">{line.category ?? "OpenCart"}</p>
                            </div>
                            <button type="button" onClick={() => remove(line.id)} aria-label={`Remove ${line.name}`} className="text-subtle transition-colors hover:text-danger">
                              <X className="size-3.5" />
                            </button>
                          </div>
                          <div className="mt-2.5 flex items-center justify-between">
                            <div className="flex items-center rounded-full border border-line">
                              <button type="button" onClick={() => setQty(line.id, line.qty - 1)} className="grid size-7 place-items-center text-muted hover:text-ink" aria-label="Decrease quantity">
                                <Minus className="size-3.5" />
                              </button>
                              <span className="w-6 text-center text-[12px] font-medium tabular">{line.qty}</span>
                              <button type="button" onClick={() => setQty(line.id, line.qty + 1)} className="grid size-7 place-items-center text-muted hover:text-ink" aria-label="Increase quantity">
                                <Plus className="size-3.5" />
                              </button>
                            </div>
                            <p className="text-[13px] font-medium tabular">{formatCents(line.priceCents * line.qty)}</p>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-line px-6 py-5">
                  <div className="flex items-center justify-between text-[13px] text-muted">
                    <span>Subtotal</span>
                    <span className="text-[15px] font-semibold text-ink tabular">{formatCents(subtotalCents)}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-subtle">Shipping and discounts are calculated at checkout.</p>
                  <Link
                    to="/cart"
                    onClick={closeBag}
                    className="mt-3 flex h-10 items-center justify-center rounded-full border border-line-strong text-[12.5px] font-medium text-ink transition-colors hover:bg-paper"
                  >
                    View full bag
                  </Link>
                  <Link
                    to="/checkout"
                    onClick={closeBag}
                    className="mt-4 flex h-12 items-center justify-center gap-2 rounded-full bg-accent text-[13.5px] font-medium text-white shadow-[0_14px_30px_-16px_rgba(44,107,250,0.9)] transition-colors hover:bg-accent-hover"
                  >
                    Checkout
                    <ArrowRight className="size-4" />
                  </Link>
                </div>
              </>
            )}
          </motion.aside>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
