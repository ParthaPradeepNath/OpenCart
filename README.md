# OpenCart — Storefront & Seller Dashboard

OpenCart is a two-sided commerce app: a buyer-facing storefront and a seller back office, both
React + Vite + Tailwind apps talking to one Fastify API over Postgres.

```
frontend/            one Vite app: storefront (public) + dashboard (seller)  :5173
  src/pages          storefront routes: home, shop, product, cart, checkout, order, account
  src/features       product cards, cart drawer, home hero, wishlist sync
  src/components     common (icons, brand, theme) · layout (header, footer) · ui
  src/services       api client, auth client, auth + wishlist services
  src/stores         cart and wishlist state
  src/hooks          useSession, useWishlistIds
  src/routes         route table; /admin/* lazy-loads the dashboard
  src/admin          seller dashboard, mounted at /admin/ (lazy chunk)
    src/pages        dashboard, products, orders, customers, discounts, finances,
                     analytics, content, settings, assistant
    src/features     per-domain components, query hooks and api modules
    src/components   common · layout (shell, sidebar, topbar) · ui · charts
    src/styles       dashboard theme, scoped to .admin-shell
backend/             Fastify 5 API                                       :4000
  src/routes         admin routes + public /api/store/* catalogue & checkout
  src/controllers    request handlers      src/services  domain queries
  src/db             Drizzle schema, migrations
  src/seed.ts        deterministic demo store (120 days of orders)
shared/              Zod contracts, domain types and money formatting
docs/                admin-merge.md — how the dashboard moved into the storefront
```

## Run it

Requires Bun and a Postgres database (Neon works).

```bash
bun install
cp backend/.env.example backend/.env.local   # fill DATABASE_URL and BETTER_AUTH_SECRET
bun run db:migrate
bun run seed
bun run dev                                  # app :5173, api :4000
```

Everything is served from **http://127.0.0.1:5173**:

- `/` — storefront. Browse, add to bag, check out as a guest.
- `/login` — sign in; `/signup` — create a Seller or Buyer account. Both use the same
  design, with links between them.
- `/admin` — seller dashboard; the route is protected, so signing in as a seller
  (`admin@opencart.dev / opencart1234`) lands here, while buyers stay on the storefront.
  The dashboard is a lazy-loaded subtree of the storefront app — see
  [docs/admin-merge.md](docs/admin-merge.md).

Individual apps: `bun run dev:frontend`, `bun run dev:backend`.

## Test

Vitest runs four projects: `shared` and `backend` unit tests, `frontend` component tests in
jsdom, and `backend-integration`, which drives the real Fastify app against Postgres.

```bash
bun run db:test:up        # Postgres 16 on :5433 (Docker)
bun run test              # all projects
bun run test:unit         # unit + component tests, no database needed
bun run test:integration  # routes through app.inject() against Postgres
bun run test:watch
bun run test:coverage
bun run db:test:down      # remove the test database
```

Integration tests read `TEST_DATABASE_URL` (default
`postgresql://opencart:opencart@127.0.0.1:5433/opencart_test`), apply migrations once per run and
truncate between tests. Point it at any disposable Postgres in CI.

- Unit tests sit beside the code they cover (`money.test.ts` next to `money.ts`).
- Backend integration tests live in `backend/test/integration`; fixtures and auth helpers in
  `backend/test/helpers`.
- Component tests render with the providers a screen needs (Testing Library) and stub `fetch`
  where a service is involved.

## Storefront

- Landing page with an editorial hero, department tiles, the trending edit, brand story and newsletter.
- `/shop` with department filters, search and sorting; `/product/:slug` with quantity, stock and related items.
- Persistent bag with a slide-over drawer, free-shipping progress and quantity controls.
- Guest checkout that validates on the server, applies discount codes, reserves stock and writes a real
  order into the same tables the admin reads — new orders appear in the dashboard straight away.
- Order confirmation at `/order/:orderNo` with items, totals and the delivery address.

## Admin

| Step | Screen                                                                                    |
| ---- | ----------------------------------------------------------------------------------------- |
| A0   | App shell: sidebar, top bar, command palette, theme, auth guard                           |
| A1   | Dashboard: KPIs, profit, best sellers, weekday activity, repeat-rate gauge, widget drawer |
| A2   | Products: list, create, edit, archive                                                     |
| A3   | Orders: filters, detail, ship, refund, packing slip                                       |
| A4   | Customers and discount codes                                                              |
| A5   | Finances: invoices, payments, reports with CSV                                            |
| A6   | Analytics, content pages, settings, help                                                  |
| A7   | Role-aware nav, audit log, keyboard rows, dark mode                                       |
| A8   | AI Assistant on Gemini with SEO, sales, fraud and ads tools                               |

## Public API

| Endpoint                         | Purpose                                                                   |
| -------------------------------- | ------------------------------------------------------------------------- |
| `GET /api/store/catalog`         | Active products with department counts (`q`, `category`, `sort`, `limit`) |
| `GET /api/store/products/:slug`  | Product detail plus related items                                         |
| `POST /api/store/orders`         | Guest checkout: validates items, stock and discount, creates the order    |
| `GET /api/store/orders/:orderNo` | Order confirmation payload                                                |

## Conventions

- Money is integer cents everywhere, shown in INR with `formatCents` (whole rupees, lakh/crore compact).
- Server checks authorisation on every admin write (`requireRole`); `/api/store/*` is public by design.
- Shared types live in `shared/`; both apps import them via `@opencart/shared`.
