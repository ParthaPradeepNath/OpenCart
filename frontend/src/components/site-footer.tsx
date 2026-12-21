import { Link } from "react-router-dom";
import { ArrowUpRight } from "@/components/icons";
import { BrandMark } from "@/components/brand";

type IconProps = React.SVGProps<SVGSVGElement>;

const iconBase = {
  viewBox: "0 0 24 24",
  fill: "currentColor",
} as const;

const Instagram = (props: IconProps) => (
  <svg {...iconBase} {...props}>
    <path d="M12 2.2c3.2 0 3.6 0 4.85.07 1.17.05 1.8.25 2.23.42.56.22.96.48 1.38.9.42.42.68.82.9 1.38.17.42.37 1.06.42 2.23.06 1.25.07 1.63.07 4.8s0 3.55-.07 4.8c-.05 1.17-.25 1.8-.42 2.23a3.7 3.7 0 0 1-.9 1.38c-.42.42-.82.68-1.38.9-.42.17-1.06.37-2.23.42-1.25.06-1.63.07-4.85.07s-3.6 0-4.85-.07c-1.17-.05-1.8-.25-2.23-.42a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.17-.42-.37-1.06-.42-2.23C2.2 15.55 2.2 15.17 2.2 12s0-3.55.07-4.8c.05-1.17.25-1.8.42-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.17 1.06-.37 2.23-.42C9.45 2.2 9.83 2.2 12 2.2Zm0 1.8c-3.14 0-3.5 0-4.74.07-1.14.05-1.76.24-2.17.4-.54.22-.93.47-1.34.88-.4.41-.66.8-.88 1.34-.16.41-.35 1.03-.4 2.17C2.4 10 2.4 10.36 2.4 12s0 2 .07 3.24c.05 1.14.24 1.76.4 2.17.22.54.47.93.88 1.34.41.4.8.66 1.34.88.41.16 1.03.35 2.17.4 1.24.07 1.6.07 4.74.07s3.5 0 4.74-.07c1.14-.05 1.76-.24 2.17-.4.54-.22.93-.47 1.34-.88.4-.41.66-.8.88-1.34.16-.41.35-1.03.4-2.17.07-1.24.07-1.6.07-3.24s0-2-.07-3.24c-.05-1.14-.24-1.76-.4-2.17a3.6 3.6 0 0 0-.88-1.34 3.6 3.6 0 0 0-1.34-.88c-.41-.16-1.03-.35-2.17-.4C13.5 4 13.14 4 12 4Z" />
    <path d="M12 7.2a4.8 4.8 0 1 0 0 9.6 4.8 4.8 0 0 0 0-9.6Zm0 7.92a3.12 3.12 0 1 1 0-6.24 3.12 3.12 0 0 1 0 6.24Z" />
    <circle cx="17.1" cy="6.9" r="1.15" />
  </svg>
);

const XSocial = (props: IconProps) => (
  <svg {...iconBase} {...props}>
    <path d="M17.3 3h3.1l-6.8 7.8L21.6 21h-6.2l-4.3-5.6L6.1 21H3l7.3-8.3L2.8 3h6.4l3.9 5.2L17.3 3Zm-1.1 16.1h1.7L7.9 4.8H6.1l10.1 14.3Z" />
  </svg>
);

const LinkedIn = (props: IconProps) => (
  <svg {...iconBase} {...props}>
    <path d="M6.94 8.5H3.7V21h3.24V8.5ZM5.32 3a1.88 1.88 0 1 0 0 3.76 1.88 1.88 0 0 0 0-3.76ZM20.3 13.9c0-3.3-1.76-4.84-4.11-4.84-1.9 0-2.75 1.04-3.23 1.78V8.5H9.72V21h3.24v-6.98c0-1.84.35-3.62 2.63-3.62 2.24 0 2.27 2.1 2.27 3.74V21h3.24l-.8-7.1Z" />
  </svg>
);

const COLUMNS = [
  {
    title: "Shop",
    links: [
      { label: "All products", to: "/shop" },
      { label: "Audio", to: "/shop/audio" },
      { label: "Computing", to: "/shop/computing" },
      { label: "Gaming", to: "/shop/gaming" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", to: "/pages/about-us" },
      { label: "How we test", to: "/pages/how-we-test-headphones" },
      { label: "Newsletter", to: "/#newsletter" },
      { label: "Contact", to: "mailto:hello@opencart.dev" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Shipping & delivery", to: "/pages/shipping-policy" },
      { label: "Returns & refunds", to: "/pages/returns-refunds" },
      { label: "Your bag", to: "/cart" },
      { label: "Search", to: "/shop" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Sign in", to: "/login" },
      { label: "Create account", to: "/signup" },
      { label: "Checkout", to: "/checkout" },
      { label: "Seller dashboard", to: "/admin" },
    ],
  },
];

const SOCIALS = [
  { label: "Instagram", href: "https://instagram.com", Icon: Instagram },
  { label: "X", href: "https://x.com", Icon: XSocial },
  { label: "LinkedIn", href: "https://linkedin.com", Icon: LinkedIn },
];

const PAYMENTS = ["UPI", "Visa", "Mastercard", "Amex", "COD"];

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-paper-deep">
      <div className="mx-auto max-w-[1240px] px-5">
        <div className="grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr] lg:gap-8">
          <div className="max-w-[280px]">
            <Link to="/" className="flex items-center gap-2.5">
              <BrandMark size={32} />
              <span className="display text-[23px] leading-none tracking-[-0.03em]">OpenCart</span>
            </Link>
            <p className="mt-4 text-[13px] leading-relaxed text-muted">
              A small catalogue of things that earn their place — chosen once, priced honestly, shipped from Bengaluru.
            </p>
            <div className="mt-5 flex items-center gap-2">
              {SOCIALS.map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  className="grid size-9 place-items-center rounded-full border border-line bg-surface text-ink-soft transition-colors hover:border-line-strong hover:text-ink"
                >
                  <Icon className="size-[15px]" />
                </a>
              ))}
            </div>
            <a
              href="mailto:hello@opencart.dev"
              className="mt-5 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-accent hover:underline"
            >
              hello@opencart.dev
              <ArrowUpRight className="size-3.5" />
            </a>
          </div>

          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-subtle">{column.title}</p>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    {link.to.startsWith("mailto:") || link.to.startsWith("/#") ? (
                      <a href={link.to} className="text-[13px] text-ink-soft transition-colors hover:text-ink">
                        {link.label}
                      </a>
                    ) : (
                      <Link to={link.to} className="text-[13px] text-ink-soft transition-colors hover:text-ink">
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="flex flex-col gap-4 border-t border-line py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11.5px] text-subtle">
            © {new Date().getFullYear()} OpenCart Technologies Pvt. Ltd. · GSTIN 29ABCDE1234F1Z5 · All prices include GST.
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {PAYMENTS.map((payment) => (
              <span
                key={payment}
                className="rounded-[6px] border border-line bg-surface px-2 py-1 text-[9.5px] font-medium uppercase tracking-[0.08em] text-subtle"
              >
                {payment}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-hidden px-5 pb-2">
        <p
          aria-hidden="true"
          className="display select-none bg-gradient-to-b from-ink/25 via-ink/12 to-ink/[0.04] bg-clip-text text-center text-[clamp(72px,16.5vw,210px)] leading-[0.78] tracking-[-0.055em] text-transparent"
        >
          OpenCart
        </p>
      </div>
    </footer>
  );
}
