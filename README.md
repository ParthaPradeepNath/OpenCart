# OpenCart — Seller Dashboard

The back office for OpenCart: a React admin app talking to a Fastify API over Postgres.
This repository currently implements the seller/admin half of `prd.md` (the storefront
comes later) and follows `admin-panel-prd.md`.

## Layout

```
frontend/            React 19 + Vite + Tailwind 4 admin app
  src/components     design system, layout shell, icons
  src/features       auth, dashboard, products
backend/             Fastify 5 API
  src/db             Drizzle schema, migrations in db/migrations
  src/routes         dashboard, products, orders
  src/seed.ts        deterministic demo store (120 days of orders)
shared/              Zod contracts and domain types used by both sides
```

## Run it

Requires Bun and a Postgres database (Neon works).

```bash
bun install
cp backend/.env.example backend/.env.local   # fill DATABASE_URL and BETTER_AUTH_SECRET
bun run db:migrate
bun run seed
bun run dev                                  # frontend :5173, api :4000
```

`bun run dev` starts both apps. Open http://127.0.0.1:5173 and sign in with the seeded owner:

```
admin@opencart.dev / opencart1234
```

## What is built

| Step | Screen | State |
|---|---|---|
| A0 | App shell: sidebar, top bar, command palette, theme, auth guard | Done |
| A1 | Dashboard: KPIs, profit chart, best sellers, weekday activity, repeat rate, Add widget drawer with drag-and-drop placement, removable KPI and dashboard widgets | Done on seeded data |
| A2 | Products: list with search/filter/sort/paging, create, edit, archive | Done |
| A3 | Orders: list, filters, order page, ship with tracking, refund, packing slip | Done |
| A4 | Customers: list, profile, history, tags, consent, anonymise. Discounts: codes with live preview | Done |
| A5 | Finances: invoices with hosted invoice page, payment log, sales/profit/tax reports with CSV | Done |
| A6 | Analytics (traffic, funnel, cohorts), content pages/posts, settings, help | Done |
| A7 | Hardening: role-aware nav and routes, audit log, keyboard rows, skip link, empty states, dark mode | Done |
| A8 | AI Assistant: Gemini chat plus SEO, sales, fraud and ads tools | Done |

The AI Assistant runs on the Gemini API through `backend/src/lib/ai.ts`. The key stays on the
server (`GEMINI_API_KEY` in `backend/.env.local`); the browser never sees it. Chat, SEO copy,
fraud scoring and channel advice each ask the model for JSON and validate it with Zod. Requests
are rate limited to 20 per user per hour and 200k tokens per day.

## Conventions

- Money is integer cents everywhere; the UI formats with `formatCents`.
- Server checks authorisation on every write (`requireRole`); the UI hides what a role cannot do.
- Products archive instead of delete once an order points at them.
- Write actions show a notch toast; the loading, empty and error states are part of each screen.

## Scripts

```bash
bun run dev            # both apps
bun run dev:frontend
bun run dev:backend
bun run typecheck      # both packages
bun run db:generate    # new migration from schema changes
bun run db:migrate
bun run seed           # wipes and reseeds demo data
```
