# OpenCart — Storefront & Seller Dashboard

OpenCart is a two-sided commerce app: a buyer-facing storefront and a seller back office, both
React + Vite + Tailwind apps talking to one Express API over Postgres.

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
backend/             Express 5 API                                       :4000
  src/routes         admin routes + public /api/store/* catalogue & checkout
  src/controllers    request handlers      src/services  domain queries
  src/db             Drizzle schema, migrations
  src/seed.ts        deterministic demo store (120 days of orders)
  src/services       storage.service (object storage) · media.service (Imaginary URLs)
  src/scripts        media-sync — uploads the seeded catalogue into object storage
shared/              Zod contracts, domain types and money formatting
docs/                srs.md — what the system must do, and how it is verified
                     images.md — image storage, Imaginary delivery and the migration
                     admin-merge.md — how the dashboard moved into the storefront
docker-compose.yml   production stack: web (nginx) + api + imaginary + db (Postgres)
compose.media.yaml   dev helper: Imaginary on :8088 for the local API
docker/imaginary.Dockerfile  builds Imaginary from source (the upstream image is amd64-only)
backend/Dockerfile   API image — applies migrations, then starts the server
frontend/Dockerfile  builds the SPA and serves it from nginx
```

## Run it locally

Requires Bun and a Postgres database (Neon works). Prefer containers? Skip to
[Run it with Docker](#run-it-with-docker).

```bash
bun install
cp backend/.env.example backend/.env.local   # fill DATABASE_URL and BETTER_AUTH_SECRET
bun run db:migrate:prod
bun run seed
bun run media:sync                           # move the catalogue images into storage
docker compose -f compose.media.yaml up -d   # Imaginary on :8088, proxied at /img
bun run dev                                  # app :5173, api :4000
```

Images are stored as object keys and served through [Imaginary](https://github.com/h2non/imaginary)
(resize + webp), see [docs/images.md](docs/images.md). Without a bucket the objects go to
`backend/.media/`; without Imaginary running unset `MEDIA_ORIGIN` and the app serves the raw files.

Everything is served from **http://127.0.0.1:5173**:

- `/` — storefront. Browse, add to bag, check out as a guest.
- `/login` — sign in; `/signup` — create a Seller or Buyer account. Both use the same
  design, with links between them.
- `/admin` — seller dashboard; the route is protected, so signing in as a seller
  (`admin@opencart.dev / opencart1234`) lands here, while buyers stay on the storefront.
  The dashboard is a lazy-loaded subtree of the storefront app — see
  [docs/admin-merge.md](docs/admin-merge.md).

Individual apps: `bun run dev:frontend`, `bun run dev:backend`.

## Run it with Docker

One compose file builds the SPA, the API and a Postgres database, with migrations applied on startup.

```bash
cp .env.docker.example .env     # set BETTER_AUTH_SECRET
docker compose up --build       # app on http://localhost:8080
docker compose run --rm seed    # optional demo store, 120 days of orders
docker compose run --rm seed bun src/scripts/media-sync.ts   # upload the catalogue images
```

Set `MEDIA_S3_*` in `.env` to keep the images in an S3-compatible bucket (Cloudflare R2 works on
its free tier); leave them blank and they live in the `media-data` volume instead.

- `web` serves the built SPA from nginx and proxies `/api/*` to `api`, so the browser only ever
  talks to a single origin.
- `api` waits for the database, runs the Drizzle migrations, then starts Express on port 4000
  (internal only, reachable through the proxy).
- `db` is Postgres 16 on a named volume: `docker compose down` keeps data, `docker compose down -v`
  wipes it.
- `seed` runs behind the `tools` profile and creates the demo catalogue plus
  `admin@opencart.dev / opencart1234`.

Everything is configured through `.env` (gitignored):

| Variable             | Purpose                                                     |
| -------------------- | ----------------------------------------------------------- |
| `APP_ORIGIN`         | Public URL the browser uses; must match the port you expose |
| `WEB_PORT`           | Host port mapped to nginx (default `8080`)                  |
| `POSTGRES_PASSWORD`  | Password for the bundled database                           |
| `BETTER_AUTH_SECRET` | Session signing key — `openssl rand -base64 32`             |
| `COOKIE_SECURE`      | `true` behind HTTPS; `false` keeps cookies on http demos    |
| `GEMINI_API_KEY`     | Optional; enables the dashboard AI assistant                |

Handy commands: `docker compose logs -f api`, `docker compose exec api sh`,
`docker compose exec db psql -U opencart`, `docker compose build api` after backend changes.

## Test

Vitest runs four projects: `shared` and `backend` unit tests, `frontend` component tests in
jsdom, and `backend-integration`, which drives the real Express app against Postgres through supertest.

```bash
bun run db:test:up        # Postgres 16 on :5433 (compose.test.yaml)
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
- Saved addresses: buyers keep an address book in `/account`, and checkout fills the default one in.
- Full order detail inside `/account` — line items, totals, delivery address, tracking — with **Buy again**
  that re-adds everything still in stock to the bag.
- Product reviews with star breakdowns, verified-purchase badges and a live rating average that updates the
  catalogue and product page.
- SEO: per-route title, description, Open Graph and canonical tags, Product/Organization/Collection JSON-LD,
  and a generated `/sitemap.xml` plus `/robots.txt` built from the live catalogue and published pages.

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

| Endpoint                                | Purpose                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------- |
| `GET /api/store/catalog`                | Active products with department counts (`q`, `category`, `sort`, `limit`) |
| `GET /api/store/products/:slug`         | Product detail plus related items                                         |
| `POST /api/store/orders`                | Guest checkout: validates items, stock and discount, creates the order    |
| `GET /api/store/orders/:orderNo`        | Order confirmation payload (token, buyer session or staff role)           |
| `GET /api/store/products/:slug/reviews` | Published reviews with average and star breakdown                         |
| `GET /sitemap.xml`                      | Sitemap of active products and published pages                            |
| `GET /robots.txt`                       | Crawl rules pointing at the sitemap                                       |

## Conventions

- Money is integer cents everywhere, shown in INR with `formatCents` (whole rupees, lakh/crore compact).
- Server checks authorisation on every admin write (`requireRole`); `/api/store/*` is public by design.
- Shared types live in `shared/`; both apps import them via `@opencart/shared`.
