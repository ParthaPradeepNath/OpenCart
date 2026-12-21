import { motion } from "motion/react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bag, Check, Shield, Store } from "@/components/icons";
import { ProductArt } from "@/components/product-art";
import { cn } from "@/lib/cn";
import { isStaff, signIn } from "@/lib/session";

const DEMO = {
  seller: { email: "admin@opencart.dev", password: "opencart1234", note: "Owner · full dashboard access" },
  buyer: { email: "buyer@opencart.dev", password: "buyer1234", note: "Customer · storefront only" },
} as const;

type Tab = keyof typeof DEMO;

export function LoginPage() {
  const [tab, setTab] = useState<Tab>(() => (new URLSearchParams(window.location.search).get("as") === "seller" ? "seller" : "buyer"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const pick = (next: Tab) => {
    setTab(next);
    setError(null);
  };

  const useDemo = () => {
    setEmail(DEMO[tab].email);
    setPassword(DEMO[tab].password);
    setError(null);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const user = await signIn(email.trim(), password);
      window.location.assign(isStaff(user) ? "/admin" : "/");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign in");
      setPending(false);
    }
  };

  return (
    <div className="mx-auto grid min-h-[calc(100vh-160px)] max-w-[1240px] items-stretch gap-8 px-5 py-10 lg:grid-cols-[1fr_460px] lg:py-16">
      <div className="grain relative hidden overflow-hidden rounded-[30px] bg-ink p-10 text-paper lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -left-24 -top-24 size-[380px] rounded-full bg-[radial-gradient(circle_at_40%_40%,rgba(68,118,255,0.6),transparent_65%)] blur-2xl" />
        <div className="pointer-events-none absolute -bottom-28 -right-16 size-[320px] rounded-full bg-[radial-gradient(circle_at_50%_50%,rgba(184,137,66,0.4),transparent_65%)] blur-2xl" />

        <div className="relative">
          <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-paper/50">
            <span className="size-1.5 rounded-full bg-success" />
            One account, two doors
          </p>
          <h1 className="display mt-4 text-[clamp(40px,4.4vw,58px)] leading-[0.98]">
            Welcome
            <br />
            back.
          </h1>
          <p className="mt-5 max-w-[360px] text-[13.5px] leading-relaxed text-paper/65">
            Sign in as a seller to manage the store, or as a buyer to pick up where your bag left off. The same login works for both.
          </p>

          <ul className="mt-8 space-y-3 text-[12.5px] text-paper/70">
            {[
              "Seller: orders, products, customers, finances and analytics",
              "Buyer: your catalogue, bag and checkout in one place",
              "Secure sessions that expire after eight hours",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check className="mt-0.5 size-4 shrink-0 text-paper/60" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mt-10 flex items-end gap-3">
          <ProductArt slug="audio" name="Sign in" className="aspect-square w-[46%] rounded-[20px]" showChip={false} />
          <div className="flex-1 rounded-[20px] border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
            <Shield className="size-5 text-paper/70" />
            <p className="mt-3 text-[11.5px] leading-relaxed text-paper/70">Your session stays on this device and can be revoked from account settings at any time.</p>
          </div>
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="flex items-center">
        <div className="w-full rounded-[26px] border border-line bg-surface p-6 shadow-soft sm:p-8">
          <div className="flex items-center justify-between">
            <p className="display text-[26px] leading-none">Sign in</p>
            <Link to="/" className="text-[11.5px] text-muted hover:text-ink">
              Back to store
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-1 rounded-full bg-paper p-1">
            {(["buyer", "seller"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => pick(option)}
                className={cn(
                  "flex h-9 items-center justify-center gap-1.5 rounded-full text-[12px] font-medium transition-colors",
                  tab === option ? "bg-ink text-paper shadow-[0_8px_18px_-12px_rgba(31,26,15,0.8)]" : "text-muted hover:text-ink",
                )}
              >
                {option === "seller" ? <Store className="size-4" /> : <Bag className="size-4" />}
                {option === "seller" ? "Seller" : "Buyer"}
              </button>
            ))}
          </div>

          <p className="mt-3 text-[11.5px] text-subtle">
            {tab === "seller" ? "Staff sign-in — leads to the dashboard at /admin." : "Buyer sign-in — returns you to the storefront."}
          </p>

          <form onSubmit={submit} className="mt-5 space-y-3.5">
            <label className="block">
              <span className="text-[11.5px] font-medium text-muted">Email</span>
              <input
                required
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={DEMO[tab].email}
                className="mt-1.5 h-11 w-full rounded-[13px] border border-line bg-paper px-3.5 text-[13px] outline-none transition-colors placeholder:text-subtle focus:border-ink/30"
              />
            </label>
            <label className="block">
              <span className="text-[11.5px] font-medium text-muted">Password</span>
              <input
                required
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                className="mt-1.5 h-11 w-full rounded-[13px] border border-line bg-paper px-3.5 text-[13px] outline-none transition-colors placeholder:text-subtle focus:border-ink/30"
              />
            </label>

            {error ? <p className="rounded-[12px] bg-[#fdecec] px-3.5 py-2.5 text-[12px] text-danger">{error}</p> : null}

            <button
              type="submit"
              disabled={pending}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-accent text-[13px] font-medium text-white shadow-[0_14px_30px_-16px_rgba(44,107,250,0.9)] transition-colors hover:bg-accent-hover disabled:opacity-60"
            >
              {pending ? "Signing in…" : tab === "seller" ? "Sign in to dashboard" : "Sign in"}
              {!pending ? <ArrowRight className="size-4" /> : null}
            </button>
          </form>

          <div className="mt-5 rounded-[14px] border border-dashed border-line-strong bg-paper/60 p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-subtle">Demo {tab}</p>
            <p className="mt-1.5 text-[12px] text-ink-soft">
              {DEMO[tab].email} · {DEMO[tab].password}
            </p>
            <p className="mt-0.5 text-[10.5px] text-subtle">{DEMO[tab].note}</p>
            <button type="button" onClick={useDemo} className="mt-2 text-[11.5px] font-medium text-accent hover:text-accent-hover">
              Use these details
            </button>
          </div>

          <p className="mt-5 text-center text-[11px] text-subtle">
            Just browsing?{" "}
            <Link to="/" className="font-medium text-ink hover:underline">
              Continue as a guest
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
