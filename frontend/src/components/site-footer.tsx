import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "@/components/icons";

const COLUMNS = [
  {
    title: "Shop",
    links: [
      { label: "All products", to: "/shop" },
      { label: "Audio", to: "/shop?category=audio" },
      { label: "Computing", to: "/shop?category=computing" },
      { label: "Home & Living", to: "/shop?category=home-living" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Shipping & delivery", to: "/#story" },
      { label: "Returns", to: "/#story" },
      { label: "Track an order", to: "/shop" },
      { label: "Contact", to: "/#newsletter" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-paper-deep">
      <div className="mx-auto max-w-[1240px] px-5 py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <p className="display text-[30px] leading-none">OpenCart</p>
            <p className="mt-3 max-w-[280px] text-[13px] leading-relaxed text-muted">
              A small catalogue of things that earn their place — audio, computing and home essentials, chosen once and chosen well.
            </p>
            <motion.a
              href="mailto:hello@opencart.dev"
              whileHover={{ x: 2 }}
              className="mt-5 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-accent"
            >
              hello@opencart.dev
              <ArrowUpRight className="size-3.5" />
            </motion.a>
          </div>

          {COLUMNS.map((column) => (
            <div key={column.title}>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-subtle">{column.title}</p>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    {link.to.startsWith("/#") ? (
                      <a href={link.to.slice(1)} className="text-[13px] text-ink-soft transition-colors hover:text-ink">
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
            </div>
          ))}

          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-subtle">Store</p>
            <ul className="mt-4 space-y-2.5 text-[13px] text-ink-soft">
              <li>GSTIN 29ABCDE1234F1Z5</li>
              <li>Bengaluru, India</li>
              <li>Mon–Sat · 10am to 7pm</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-line pt-6 text-[11.5px] text-subtle sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} OpenCart. All prices include GST.</p>
          <p>Made with care in India.</p>
        </div>
      </div>
    </footer>
  );
}
