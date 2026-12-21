import { useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { CheckoutResult } from "@opencart/shared";
import { formatCents } from "@opencart/shared";
import { ArrowRight, Bag, Check, Shield, Truck } from "@/components/icons";
import { ProductArt } from "@/components/product-art";
import { api } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/cn";

const FREE_SHIPPING_CENTS = 149_900;
const FLAT_SHIPPING_CENTS = 9_900;

type Form = {
  name: string;
  email: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  region: string;
  postalCode: string;
  notes: string;
};

const EMPTY: Form = { name: "", email: "", phone: "", line1: "", line2: "", city: "", region: "", postalCode: "", notes: "" };

const FIELDS: { key: keyof Form; label: string; placeholder: string; type?: string; span?: boolean; optional?: boolean }[] = [
  { key: "name", label: "Full name", placeholder: "Asha Menon" },
  { key: "email", label: "Email", placeholder: "you@email.com", type: "email" },
  { key: "phone", label: "Phone", placeholder: "+91 98400 00000", type: "tel" },
  { key: "line1", label: "Address", placeholder: "Flat, house no., street", span: true },
  { key: "line2", label: "Landmark", placeholder: "Area, colony (optional)", span: true, optional: true },
  { key: "city", label: "City", placeholder: "Bengaluru" },
  { key: "region", label: "State", placeholder: "Karnataka" },
  { key: "postalCode", label: "PIN code", placeholder: "560001" },
];

export function CheckoutPage() {
  const { lines, subtotalCents, clear } = useCart();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<Form>(EMPTY);
  const [promo, setPromo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);

  const shippingCents = subtotalCents >= FREE_SHIPPING_CENTS || subtotalCents === 0 ? 0 : FLAT_SHIPPING_CENTS;
  const totalCents = subtotalCents + shippingCents;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (lines.length === 0) return;
    setPlacing(true);
    try {
      const result = await api.post<CheckoutResult>("/api/store/orders", {
        customer: { name: form.name, email: form.email, phone: form.phone || undefined },
        address: {
          line1: form.line1,
          line2: form.line2 || undefined,
          city: form.city,
          region: form.region,
          postalCode: form.postalCode,
          country: "India",
        },
        items: lines.map((line) => ({ productId: line.id, qty: line.qty })),
        discountCode: promo.trim() || undefined,
        notes: form.notes || undefined,
      });
      clear();
      void queryClient.invalidateQueries({ queryKey: ["store"] });
      navigate(`/order/${encodeURIComponent(result.orderNo)}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not place the order");
    } finally {
      setPlacing(false);
    }
  };

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-[560px] px-5 py-24 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-surface text-muted shadow-soft">
          <Bag className="size-6" />
        </span>
        <h1 className="display mt-5 text-[36px]">Your bag is empty</h1>
        <p className="mt-2 text-[13px] text-muted">Add something you’ll actually use, then come back here.</p>
        <Link to="/shop" className="mt-7 inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 text-[12.5px] font-medium text-paper">
          Browse the catalogue
          <ArrowRight className="size-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-24 pt-12">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-subtle">Checkout</p>
          <h1 className="display mt-2 text-[clamp(34px,4.4vw,52px)] leading-tight">Almost yours.</h1>
        </div>
        <Link to="/shop" className="text-[12.5px] text-muted hover:text-ink">
          Continue shopping
        </Link>
      </div>

      <form onSubmit={submit} className="mt-10 grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
        <div className="space-y-9">
          <section>
            <div className="flex items-center gap-2.5">
              <span className="grid size-6 place-items-center rounded-full bg-ink text-[10.5px] font-semibold text-paper">1</span>
              <h2 className="text-[15px] font-medium">Contact</h2>
              <span className="ml-auto text-[11px] text-subtle">We’ll email your receipt</span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {FIELDS.slice(0, 3).map((field) => (
                <Field key={field.key} field={field} value={form[field.key]} onChange={(value) => setForm((current) => ({ ...current, [field.key]: value }))} />
              ))}
            </div>
          </section>

          <section>
            <div className="flex items-center gap-2.5">
              <span className="grid size-6 place-items-center rounded-full bg-ink text-[10.5px] font-semibold text-paper">2</span>
              <h2 className="text-[15px] font-medium">Shipping address</h2>
              <span className="ml-auto text-[11px] text-subtle">Ships within India · GST included</span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {FIELDS.slice(3).map((field) => (
                <Field key={field.key} field={field} value={form[field.key]} onChange={(value) => setForm((current) => ({ ...current, [field.key]: value }))} />
              ))}
            </div>
            <label className="mt-3 block">
              <span className="text-[11.5px] font-medium text-muted">Order notes (optional)</span>
              <textarea
                value={form.notes}
                onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
                rows={3}
                placeholder="Delivery instructions, gift message…"
                className="mt-1.5 w-full resize-none rounded-[14px] border border-line bg-surface px-3.5 py-2.5 text-[13px] outline-none transition-colors placeholder:text-subtle focus:border-ink/30"
              />
            </label>
          </section>

          <section className="rounded-[18px] border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[11.5px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="size-4 text-accent" />
                Dispatched in 24h
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Shield className="size-4 text-accent" />
                Secure payments
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="size-4 text-accent" />
                30-day returns
              </span>
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-[24px] border border-line bg-surface p-5 shadow-soft">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-medium">Order summary</h2>
              <span className="text-[11.5px] text-subtle tabular">
                {lines.reduce((sum, line) => sum + line.qty, 0)} items
              </span>
            </div>

            <ul className="mt-4 max-h-[280px] space-y-3 overflow-y-auto pr-1">
              {lines.map((line) => (
                <li key={line.id} className="flex items-center gap-3">
                  <ProductArt
                    slug={line.category?.toLowerCase().replace(/ & /g, "-").replace(/ /g, "-")}
                    name={line.name}
                    className="size-12 shrink-0 rounded-[10px]" showChip={false}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-medium">{line.name}</p>
                    <p className="text-[11px] text-subtle tabular">
                      {line.qty} × {formatCents(line.priceCents)}
                    </p>
                  </div>
                  <p className="text-[12.5px] font-medium tabular">{formatCents(line.priceCents * line.qty)}</p>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex gap-2">
              <input
                value={promo}
                onChange={(event) => setPromo(event.target.value.toUpperCase())}
                placeholder="Discount code"
                className="h-10 min-w-0 flex-1 rounded-full border border-line bg-paper px-4 text-[12.5px] uppercase tracking-wide outline-none placeholder:normal-case placeholder:tracking-normal placeholder:text-subtle focus:border-ink/30"
                aria-label="Discount code"
              />
              <span className="inline-flex h-10 items-center rounded-full border border-line px-4 text-[11.5px] text-subtle">Applied at confirmation</span>
            </div>

            <dl className="mt-5 space-y-2.5 border-t border-line pt-4 text-[12.5px]">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="tabular">{formatCents(subtotalCents)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Shipping</dt>
                <dd className="tabular">{shippingCents === 0 ? "Free" : formatCents(shippingCents)}</dd>
              </div>
              <div className="flex justify-between pt-1 text-[14px] font-semibold">
                <dt>Total</dt>
                <dd className="tabular">{formatCents(totalCents)}</dd>
              </div>
            </dl>

            {error ? <p className="mt-4 rounded-[12px] bg-[#fdecec] px-3.5 py-2.5 text-[12px] text-danger">{error}</p> : null}

            <motion.button
              type="submit"
              disabled={placing}
              whileTap={{ scale: 0.99 }}
              className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent text-[13.5px] font-medium text-white shadow-[0_16px_34px_-18px_rgba(44,107,250,0.9)] transition-colors hover:bg-accent-hover disabled:opacity-60"
            >
              {placing ? "Placing order…" : `Place order · ${formatCents(totalCents)}`}
              {!placing ? <ArrowRight className="size-4" /> : null}
            </motion.button>
            <p className="mt-3 text-center text-[10.5px] leading-relaxed text-subtle">
              By placing the order you agree to our returns and shipping terms.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}

function Field({
  field,
  value,
  onChange,
}: {
  field: { key: keyof Form; label: string; placeholder: string; type?: string; span?: boolean; optional?: boolean };
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className={cn("block", field.span && "sm:col-span-3")}>
      <span className="text-[11.5px] font-medium text-muted">
        {field.label}
        {field.optional ? <span className="text-subtle"> — optional</span> : null}
      </span>
      <input
        required={!field.optional}
        type={field.type ?? "text"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={field.placeholder}
        className="mt-1.5 h-11 w-full rounded-[13px] border border-line bg-surface px-3.5 text-[13px] outline-none transition-colors placeholder:text-subtle focus:border-ink/30"
      />
    </label>
  );
}
