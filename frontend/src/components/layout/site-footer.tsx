import { FaInstagram, FaLinkedinIn, FaXTwitter } from "react-icons/fa6";
import { Link } from "react-router-dom";

import { BrandMark } from "@/components/common/brand";
import { NewsletterForm } from "@/components/layout/newsletter-form";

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
      { label: "My profile", to: "/account" },
      { label: "Sign in", to: "/login" },
      { label: "Create account", to: "/signup" },
      { label: "Checkout", to: "/checkout" },
      { label: "Seller dashboard", to: "/admin" },
    ],
  },
];

const SOCIALS = [
  { label: "Instagram", href: "https://instagram.com", Icon: FaInstagram },
  { label: "X", href: "https://x.com", Icon: FaXTwitter },
  { label: "LinkedIn", href: "https://linkedin.com", Icon: FaLinkedinIn },
];

export function SiteFooter() {
  return (
    <footer className="mt-24">
      <div className="mx-auto max-w-[1240px] px-5">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <div className="grain relative flex min-h-[300px] flex-col overflow-hidden rounded-[32px] bg-[linear-gradient(155deg,#15329a_0%,#2c6bfa_48%,#6f9bff_100%)] p-7 text-white shadow-[0_28px_70px_-38px_rgba(21,50,154,0.75)] sm:p-8 lg:min-h-[380px]">
            <Link to="/" className="relative flex items-center gap-2.5">
              <BrandMark size={34} />
              <span className="display text-[24px] leading-none tracking-[-0.03em] text-white">
                OpenCart
              </span>
            </Link>

            <p className="relative mt-auto max-w-[240px] pt-12 text-[18px] leading-snug text-white/85 sm:text-[20px]">
              A small catalogue that earns its place.
            </p>

            <div className="relative mt-8 flex items-center justify-between gap-4">
              <p className="display text-[15px] text-white/70 italic">
                Stay in touch!
              </p>
              <div className="flex items-center gap-2">
                {SOCIALS.map(({ label, href, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    className="grid size-9 place-items-center rounded-[10px] bg-black/35 text-white/90 transition-colors hover:bg-black/55 hover:text-white"
                  >
                    <Icon className="size-4" aria-hidden />
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="border-line bg-surface shadow-soft flex flex-col rounded-[32px] border p-7 sm:p-8">
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
              {COLUMNS.map((column) => (
                <nav key={column.title} aria-label={column.title}>
                  <p className="display text-subtle text-[15px] italic">
                    {column.title}
                  </p>
                  <ul className="mt-4 space-y-2.5">
                    {column.links.map((link) => (
                      <li key={link.label}>
                        {link.to.startsWith("mailto:") ? (
                          <a
                            href={link.to}
                            className="text-ink-soft hover:text-ink text-[13px] transition-colors"
                          >
                            {link.label}
                          </a>
                        ) : (
                          <Link
                            to={link.to}
                            className="text-ink-soft hover:text-ink text-[13px] transition-colors"
                          >
                            {link.label}
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </nav>
              ))}
            </div>

            <div className="mt-10 flex flex-col gap-5 sm:mt-auto">
              <div
                aria-hidden
                className="border-line-strong w-full border-t border-dashed"
              />
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="sm:max-w-[260px]">
                  <p className="text-subtle text-[13px]">First to know,</p>
                  <p className="text-ink mt-0.5 text-[17px] leading-snug font-medium">
                    rarely emailed.
                  </p>
                </div>
                <NewsletterForm className="w-full sm:max-w-[330px]" />
              </div>
              <p className="text-subtle mt-1 text-[11.5px]">
                © {new Date().getFullYear()} OpenCart Technologies Pvt. Ltd. ·
                All prices include GST.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="relative mx-auto mt-6 max-w-[1240px] px-5">
        <svg
          viewBox="0 0 1200 260"
          preserveAspectRatio="xMidYMax meet"
          className="w-full [filter:drop-shadow(0_4px_3px_rgba(13,30,86,0.42))_drop-shadow(0_20px_16px_rgba(13,30,86,0.26))_drop-shadow(0_48px_40px_rgba(13,30,86,0.14))] select-none dark:[filter:drop-shadow(0_6px_6px_rgba(0,0,0,0.6))_drop-shadow(0_26px_26px_color-mix(in_oklab,var(--accent)_30%,transparent))_drop-shadow(0_54px_44px_color-mix(in_oklab,var(--accent)_16%,transparent))]"
          role="presentation"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id="footer-wordmark-fill"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="1" />
              <stop offset="42%" stopColor="var(--accent)" stopOpacity="0.62" />
              <stop
                offset="100%"
                stopColor="var(--accent)"
                stopOpacity="0.22"
              />
            </linearGradient>
          </defs>
          <text
            x="0"
            y="248"
            textLength="1200"
            lengthAdjust="spacingAndGlyphs"
            fill="url(#footer-wordmark-fill)"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 260,
              letterSpacing: "-0.03em",
            }}
          >
            OpenCart
          </text>
        </svg>
      </div>
    </footer>
  );
}
