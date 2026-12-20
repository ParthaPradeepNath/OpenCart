import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpRight, Check, ShieldCheck, Sparkles, Zap } from "@/components/icons";
import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { signIn } from "@/lib/auth-client";

const HIGHLIGHTS = [
  { icon: Zap, title: "Orders in one screen", body: "See a new order and ship it without leaving the page." },
  { icon: Sparkles, title: "Numbers you trust", body: "Profit, repeat rate and stock from one source of truth." },
  { icon: ShieldCheck, title: "Every action audited", body: "Refunds and status changes record who and when." },
];

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@opencart.dev");
  const [password, setPassword] = useState("opencart1234");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    const { error: authError } = await signIn.email({ email, password });
    setPending(false);
    if (authError) {
      setError(authError.message ?? "That email and password don’t match.");
      return;
    }
    navigate("/", { replace: true });
  };

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="relative hidden overflow-hidden bg-[#101a34] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -left-24 top-1/3 size-[420px] rounded-full bg-[#2c6bfa]/40 blur-[120px]" />
        <div className="pointer-events-none absolute -right-20 bottom-0 size-[320px] rounded-full bg-[#7c5cfc]/30 blur-[100px]" />

        <div className="relative flex items-center gap-2.5">
          <BrandMark size={32} />
          <span className="text-[17px] font-semibold tracking-[-0.02em]">OpenCart</span>
        </div>

        <div className="relative max-w-[440px]">
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-white/50">Seller dashboard</p>
          <h1 className="mt-3 text-[34px] font-semibold leading-[1.15] tracking-[-0.03em]">
            Run the store from one calm place.
          </h1>
          <p className="mt-3 text-[14px] leading-relaxed text-white/65">
            Products, orders, customers and money — with the numbers behind every decision.
          </p>

          <div className="mt-9 space-y-4">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex gap-3">
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-[9px] bg-white/10 text-white/85">
                    <Icon className="size-4" />
                  </span>
                  <div>
                    <p className="text-[13px] font-medium">{item.title}</p>
                    <p className="text-[12px] leading-relaxed text-white/55">{item.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative flex items-center gap-4 text-[11.5px] text-white/45">
          <span className="inline-flex items-center gap-1.5"><Check className="size-3.5" /> WCAG 2.1 AA</span>
          <span className="inline-flex items-center gap-1.5"><Check className="size-3.5" /> 8-hour idle timeout</span>
          <span className="inline-flex items-center gap-1.5"><Check className="size-3.5" /> Session revoke</span>
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <BrandMark size={30} />
            <span className="text-[16px] font-semibold tracking-[-0.02em]">OpenCart</span>
          </div>

          <h2 className="text-[24px] font-semibold tracking-[-0.02em]">Welcome back</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">Sign in to your seller dashboard.</p>

          <form onSubmit={submit} className="mt-7 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@store.com"
                aria-invalid={Boolean(error)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <button type="button" className="text-[11.5px] font-medium text-primary hover:underline">
                  Forgot password?
                </button>
              </div>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-invalid={Boolean(error)}
                required
              />
            </div>

            <FieldError>{error}</FieldError>

            <Button type="submit" variant="primary" size="lg" className="w-full" disabled={pending}>
              {pending ? "Signing in…" : "Sign in"}
              {!pending ? <ArrowUpRight className="size-3.5" /> : null}
            </Button>
          </form>

          <div className="mt-6 rounded-[12px] border border-border bg-surface px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-subtle-foreground">Seeded owner</p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              <span className="font-medium text-foreground">admin@opencart.dev</span> · opencart1234
            </p>
          </div>

          <p className="mt-6 text-center text-[11.5px] text-subtle-foreground">
            Need access? Ask the store owner to invite you from Settings → Team.
          </p>
        </div>
      </div>
    </div>
  );
}
