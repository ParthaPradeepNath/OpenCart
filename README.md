# OpenCart — Storefront & Seller Dashboard

OpenCart is a two-sided commerce app: a buyer-facing storefront and a seller back office, both
React + Vite + Tailwind apps talking to one Fastify API over Postgres.

```
frontend/            buyer storefront (React 19 + Vite + Tailwind 4)      :5173
  src/features       home, shop, product, checkout, confirmation
  src/components     header, footer, cart drawer, product art, cards
admin/               seller dashboard (React 19 + Vite + Tailwind 4)     :5174
  src/features       dashboard, products, orders, customers, discounts,
                     finances, analytics, content, settings, assistant
  src/components     design system, chart kit, EvilCharts ports
backend/             Fastify 5 API                                       :4000
  src/routes         admin routes + public /api/store/* catalogue & checkout
  src/db             Drizzle schema, migrations
  src/seed.ts        deterministic demo store (120 days of orders)
shared/              Zod contracts, domain types and money formatting
```

## Run it

Requires Bun and a Postgres database (Neon works).

```bash
bun install
cp backend/.env.example backend/.env.local   # fill DATABASE_URL and BETTER_AUTH_SECRET
bun run db:migrate
bun run seed
bun run dev                                  # store :5173, admin :5174, api :4000
```

- Storefront: http://127.0.0.1:5173 — browse, add to bag, check out as a guest.
- Admin: http://127.0.0.1:5174 — sign in with `admin@opencart.dev / opencart1234`.

Individual apps: `bun run dev:frontend`, `bun run dev:admin`, `bun run dev:backend`.

## Storefront

- Landing page with an editorial hero, department tiles, the trending edit, brand story and newsletter.
- `/shop` with department filters, search and sorting; `/product/:slug` with quantity, stock and related items.
- Persistent bag with a slide-over drawer, free-shipping progress and quantity controls.
- Guest checkout that validates on the server, applies discount codes, reserves stock and writes a real
  order into the same tables the admin reads — new orders appear in the dashboard straight away.
- Order confirmation at `/order/:orderNo` with items, totals and the delivery address.

## Admin

| Step | Screen |
|---|---|
| A0 | App shell: sidebar, top bar, command palette, theme, auth guard |
| A1 | Dashboard: KPIs, profit, best sellers, weekday activity, repeat-rate gauge, widget drawer |
| A2 | Products: list, create, edit, archive |
| A3 | Orders: filters, detail, ship, refund, packing slip |
| A4 | Customers and discount codes |
| A5 | Finances: invoices, payments, reports with CSV |
| A6 | Analytics, content pages, settings, help |
| A7 | Role-aware nav, audit log, keyboard rows, dark mode |
| A8 | AI Assistant on Gemini with SEO, sales, fraud and ads tools |

## Public API

| Endpoint | Purpose |
|---|---|
| `GET /api/store/catalog` | Active products with department counts (`q`, `category`, `sort`, `limit`) |
| `GET /api/store/products/:slug` | Product detail plus related items |
| `POST /api/store/orders` | Guest checkout: validates items, stock and discount, creates the order |
| `GET /api/store/orders/:orderNo` | Order confirmation payload |

## Conventions

- Money is integer cents everywhere, shown in INR with `formatCents` (whole rupees, lakh/crore compact).
- Server checks authorisation on every admin write (`requireRole`); `/api/store/*` is public by design.
- Shared types live in `shared/`; both apps import them via `@opencart/shared`.
