import { useState } from "react";

import { toast } from "@/lib/toast";

import { BrandMark } from "@/components/common/brand";
import {
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  ShoppingBag,
  Store,
  User,
  UserPlus,
} from "@/components/common/icons";
import { useSeo } from "@/hooks/use-seo";
import {
  isBuyer,
  signIn,
  signUp,
  type SignupRole,
} from "@/services/auth-client";
import { cn } from "@/utils/cn";

type Shot = { id: string; alt: string; ratio: string };

const leftColumn: Shot[] = [
  {
    id: "photo-1524758631624-e2822e304c36",
    alt: "A wooden desk and chair in a sunlit studio",
    ratio: "aspect-[4/3]",
  },
  {
    id: "photo-1506794778202-cad84cf45f1d",
    alt: "Portrait of a man in a dark t-shirt",
    ratio: "aspect-[4/5]",
  },
  {
    id: "photo-1441986300917-64674bd600d8",
    alt: "Racks of clothing inside a boutique",
    ratio: "aspect-[3/2]",
  },
  {
    id: "photo-1523275335684-37898b6baf30",
    alt: "A minimal wristwatch on a light background",
    ratio: "aspect-square",
  },
  {
    id: "photo-1586023492125-27b2c045efd7",
    alt: "A soft chair in a bright living room",
    ratio: "aspect-[4/5]",
  },
];

const rightColumn: Shot[] = [
  {
    id: "photo-1445205170230-053b83016050",
    alt: "A rail of neutral coats and knitwear",
    ratio: "aspect-[3/4]",
  },
  {
    id: "photo-1503602642458-232111445657",
    alt: "A pale wooden stool against a blue wall",
    ratio: "aspect-square",
  },
  {
    id: "photo-1483985988355-763728e1935b",
    alt: "Shopping bags carried through a city street",
    ratio: "aspect-[4/5]",
  },
  {
    id: "photo-1542291026-7eec264c27ff",
    alt: "A red sneaker in flight",
    ratio: "aspect-[3/2]",
  },
  {
    id: "photo-1521572163474-6864f9cf17ab",
    alt: "A plain white t-shirt on a hanger",
    ratio: "aspect-[3/4]",
  },
];

const photo = (id: string, width = 720) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=70`;

const DEMO = {
  seller: { email: "admin@opencart.dev", password: "opencart1234" },
  buyer: { email: "buyer@opencart.dev", password: "buyer1234" },
} as const;

const ROLES = [
  { value: "seller", label: "Seller", icon: Store },
  { value: "buyer", label: "Buyer", icon: ShoppingBag },
] as const satisfies readonly {
  value: SignupRole;
  label: string;
  icon: typeof Store;
}[];

function ImageColumn({
  shots,
  direction,
  duration,
}: {
  shots: Shot[];
  direction: "up" | "down";
  duration: number;
}) {
  const loop = [...shots, ...shots];
  return (
    <div className="relative min-w-0 flex-1 overflow-hidden">
      <div
        className={cn(
          "login-column flex flex-col",
          direction === "up" ? "login-column-up" : "login-column-down"
        )}
        style={{ animationDuration: `${duration}s` }}
      >
        {loop.map((shot, index) => (
          <div key={`${shot.id}-${index}`} className="pb-4">
            <img
              src={photo(shot.id)}
              alt={index < shots.length ? shot.alt : ""}
              aria-hidden={index >= shots.length}
              draggable={false}
              loading={index < 3 ? "eager" : "lazy"}
              className={cn("w-full rounded-[10px] object-cover", shot.ratio)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AuthPage({ mode }: { mode: "login" | "signup" }) {
  const signup = mode === "signup";

  useSeo({
    title: signup ? "Create an account" : "Sign in",
    path: signup ? "/signup" : "/login",
    noindex: true,
  });
  const [role, setRole] = useState<SignupRole>("seller");
  const [name, setName] = useState("");
  const [email, setEmail] = useState<string>(signup ? "" : DEMO.seller.email);
  const [password, setPassword] = useState<string>(
    signup ? "" : DEMO.seller.password
  );
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const pickRole = (next: SignupRole) => {
    setRole(next);
    setError(null);
    if (mode === "login") {
      setEmail(DEMO[next].email);
      setPassword(DEMO[next].password);
    }
  };

  const land = (signedInRole: string | undefined) => {
    const buyer = isBuyer(signedInRole);
    if (buyer !== (role === "buyer")) {
      toast(
        `${buyer ? "That’s a buyer account" : "That’s a seller account"} — opening the ${buyer ? "buyer" : "seller"} side.`,
        {
          duration: 3200,
        }
      );
    }
    window.location.assign(buyer ? "/" : "/admin");
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);

    if (mode === "signup") {
      const { data, error: authError } = await signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });
      setPending(false);
      if (authError) {
        setError(authError.message ?? "Couldn’t create that account.");
        return;
      }
      toast.success(
        role === "buyer" ? "Buyer account created" : "Seller account created"
      );
      land((data?.user as { role?: string } | undefined)?.role);
      return;
    }

    const { data, error: authError } = await signIn.email({
      email: email.trim(),
      password,
    });
    setPending(false);
    if (authError) {
      setError(authError.message ?? "That email and password don’t match.");
      return;
    }
    land((data?.user as { role?: string } | undefined)?.role);
  };

  const fieldClass =
    "h-11 rounded-[12px] border-[#e5e8ed] bg-white pl-10 text-[13.5px] text-[#0c101b] shadow-[0_1px_2px_rgba(16,24,40,0.04)] placeholder:text-[#98a1b2] focus:border-[#2c6bfa]/60 focus:ring-[#2c6bfa]/12";

  return (
    <div className="grid min-h-screen bg-[#07080a] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="relative hidden overflow-hidden bg-[#07080a] lg:block">
        <div className="absolute inset-0 flex gap-4 p-4">
          <div className="flex min-w-0 flex-[1.12] flex-col">
            <ImageColumn shots={leftColumn} direction="up" duration={46} />
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <ImageColumn shots={rightColumn} direction="down" duration={58} />
          </div>
        </div>

        <div className="login-edge login-edge-top" aria-hidden />
        <div className="login-edge login-edge-bottom" aria-hidden />

        <div className="absolute top-7 left-7 flex items-center gap-2.5 rounded-full bg-white/[0.06] py-1.5 pr-3.5 pl-1.5 text-white ring-1 ring-white/15 backdrop-blur-md">
          <BrandMark size={26} />
          <span className="text-[13px] font-semibold tracking-[-0.01em]">
            OpenCart
          </span>
        </div>
      </div>

      <div className="flex bg-[#07080a] p-4 sm:p-5">
        <div className="login-form-frame flex flex-1 items-center justify-center px-6 py-12 sm:px-10">
          <div className="w-full max-w-[384px]">
            <div className="mb-7 flex items-center gap-2.5 lg:hidden">
              <BrandMark size={30} />
              <span className="text-[16px] font-semibold tracking-[-0.02em]">
                OpenCart
              </span>
            </div>

            <div className="inline-flex rounded-full bg-[#f1f2f5] p-1 ring-1 ring-[#e7e9ee] ring-inset">
              {[
                {
                  value: "login" as const,
                  label: "Login",
                  icon: LogIn,
                  href: "/login",
                },
                {
                  value: "signup" as const,
                  label: "Sign Up",
                  icon: UserPlus,
                  href: "/signup",
                },
              ].map((tab) => (
                <a
                  key={tab.value}
                  href={tab.href}
                  aria-current={mode === tab.value ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors",
                    mode === tab.value
                      ? "bg-white text-[#0c101b] shadow-[0_1px_2px_rgba(16,24,40,0.12)]"
                      : "text-[#667085] hover:text-[#0c101b]"
                  )}
                >
                  <tab.icon className="size-[15px]" />
                  {tab.label}
                </a>
              ))}
            </div>

            <h1 className="mt-6 text-[27px] leading-tight font-semibold tracking-[-0.025em] text-[#0c101b]">
              {signup ? "Create your account" : "Welcome back"}
            </h1>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {ROLES.map((option) => {
                const selected = role === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => pickRole(option.value)}
                    aria-pressed={selected}
                    className={cn(
                      "flex items-center justify-center gap-2.5 rounded-[12px] border px-3 py-3 transition-colors",
                      selected
                        ? "border-[#2c6bfa] bg-[#f5f8ff] shadow-[0_0_0_3px_rgba(44,107,250,0.1)]"
                        : "border-[#e5e8ed] bg-white hover:border-[#cfd4dd]"
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-8 shrink-0 place-items-center rounded-[9px] transition-colors",
                        selected
                          ? "bg-[#2c6bfa]/10 text-[#2c6bfa]"
                          : "bg-[#f4f5f7] text-[#667085]"
                      )}
                    >
                      <option.icon className="size-[17px]" />
                    </span>
                    <span className="text-[13px] font-semibold text-[#0c101b]">
                      {option.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={submit} className="mt-5 space-y-4">
              {signup ? (
                <div className="space-y-2">
                  <Label
                    htmlFor="name"
                    className="text-[13px] font-medium text-[#0c101b]"
                  >
                    Full name
                  </Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute top-1/2 left-3.5 size-[17px] -translate-y-1/2 text-[#667085]" />
                    <Input
                      id="name"
                      autoComplete="name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Asha Menon"
                      aria-invalid={Boolean(error)}
                      className={fieldClass}
                      required
                    />
                  </div>
                </div>
              ) : null}

              <div className="space-y-2">
                <Label
                  htmlFor="email"
                  className="text-[13px] font-medium text-[#0c101b]"
                >
                  Email address
                </Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-[17px] -translate-y-1/2 text-[#667085]" />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@store.com"
                    aria-invalid={Boolean(error)}
                    className={fieldClass}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <Label
                    htmlFor="password"
                    className="text-[13px] font-medium text-[#0c101b]"
                  >
                    Password
                  </Label>
                  {signup ? null : (
                    <button
                      type="button"
                      onClick={() =>
                        toast(
                          "Ask the store owner to reset it from Settings → Team.",
                          { duration: 3200 }
                        )
                      }
                      className="text-[12px] font-medium text-[#475467] transition-colors hover:text-[#0c101b]"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-[17px] -translate-y-1/2 text-[#667085]" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={signup ? "new-password" : "current-password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={
                      signup ? "At least 8 characters" : "Enter your password"
                    }
                    aria-invalid={Boolean(error)}
                    className={cn(fieldClass, "pr-11")}
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    aria-pressed={showPassword}
                    className="absolute top-1/2 right-2.5 grid size-7 -translate-y-1/2 place-items-center rounded-[7px] text-[#667085] transition-colors hover:bg-[#f1f2f5] hover:text-[#0c101b]"
                  >
                    {showPassword ? (
                      <EyeOff className="size-[17px]" />
                    ) : (
                      <Eye className="size-[17px]" />
                    )}
                  </button>
                </div>
              </div>

              <FieldError>{error}</FieldError>

              <Button
                type="submit"
                className="h-11 w-full rounded-[12px] bg-[#2c6bfa] text-[14px] text-white shadow-[0_6px_16px_-8px_rgba(44,107,250,0.7)] hover:bg-[#1d59e6]"
                disabled={pending}
              >
                {pending ? (
                  <>
                    <span
                      className="size-4 animate-spin rounded-full border-2 border-white/35 border-t-white"
                      aria-hidden
                    />
                    {signup ? "Creating account…" : "Signing in…"}
                  </>
                ) : signup ? (
                  `Create ${role} account`
                ) : (
                  "Log in"
                )}
              </Button>
            </form>

            {signup ? null : (
              <div className="mt-6 rounded-[12px] border border-[#eef0f3] bg-[#f5f6f8] px-4 py-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                <p className="text-[10.5px] font-semibold tracking-[0.08em] text-[#667085] uppercase">
                  Demo accounts
                </p>
                <div className="mt-2 space-y-1.5">
                  {(["seller", "buyer"] as const).map((account) => (
                    <div
                      key={account}
                      className="flex items-center justify-between gap-3"
                    >
                      <p className="min-w-0 truncate text-[12px] leading-relaxed text-[#475467]">
                        <span className="mr-1.5 text-[10.5px] font-semibold tracking-[0.06em] text-[#98a1b2] uppercase">
                          {account}
                        </span>
                        <span className="tabular font-medium text-[#0c101b]">
                          {DEMO[account].email}
                        </span>
                        <span className="px-1.5 text-[#98a1b2]">·</span>
                        <span className="tabular">
                          {DEMO[account].password}
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setEmail(DEMO[account].email);
                          setPassword(DEMO[account].password);
                          pickRole(account);
                          setError(null);
                        }}
                        className="shrink-0 text-[11.5px] font-medium text-[#2c6bfa] hover:underline"
                      >
                        Use it
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <p className="mt-6 text-center text-[12px] text-[#667085]">
              {signup
                ? "Already have an account?"
                : "Don’t have an account yet?"}{" "}
              <a
                href={signup ? "/login" : "/signup"}
                className="font-semibold text-[#0c101b] underline decoration-[#c6ccd8] decoration-1 underline-offset-2 transition-colors hover:text-[#2c6bfa] hover:decoration-[#2c6bfa]"
              >
                {signup ? "Log in" : "Sign up"}
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

type InputProps = React.ComponentProps<"input">;

function Input({ className, type = "text", ...props }: InputProps) {
  return (
    <input
      type={type}
      className={cn(
        "h-10 w-full rounded-[10px] border border-[#e5e8ed] bg-white px-3 text-sm text-[#0c101b] placeholder:text-[#98a1b2]",
        "shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-shadow focus:border-[#2c6bfa]/60 focus:ring-4 focus:ring-[#2c6bfa]/12 focus:outline-none",
        "aria-[invalid=true]:border-[#e5484d] aria-[invalid=true]:ring-[#e5484d]/15",
        className
      )}
      {...props}
    />
  );
}

function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      className={cn("text-[13px] font-medium text-[#0c101b]", className)}
      {...props}
    />
  );
}

function FieldError({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return <p className="text-[12px] font-medium text-[#e5484d]">{children}</p>;
}

function Button({
  className,
  type = "button",
  ...props
}: React.ComponentProps<"button">) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-[10px] text-sm font-medium whitespace-nowrap transition-[background,color,box-shadow,border-color] duration-150 select-none disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}
