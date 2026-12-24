# OpenCart — Software Requirements Specification

| Field      | Value                                                                                                                                                                                           |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Document   | Software Requirements Specification (SRS)                                                                                                                                                       |
| Product    | OpenCart — storefront and seller dashboard                                                                                                                                                      |
| Version    | 1.0                                                                                                                                                                                             |
| Status     | Baseline                                                                                                                                                                                        |
| Date       | 22 December 2026                                                                                                                                                                                |
| Owner      | Engineering                                                                                                                                                                                     |
| Audience   | Maintainers, reviewers, QA, anyone onboarding onto the codebase                                                                                                                                 |
| Supersedes | — (first SRS; consolidates `prd.md`, `storefront-prd.md`, `admin-panel-prd.md`)                                                                                                                 |
| Related    | [README](../README.md) · [PRD](../prd.md) · [dashboard PRD](../admin-panel-prd.md) · [storefront PRD](../storefront-prd.md) · [admin merge](admin-merge.md) · [motion review](motion-review.md) |

## Change log

| Version | Date       | Change                                                                                                                                    |
| ------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 1.0     | 2026-12-22 | First baseline. Describes the system as built: single Vite SPA with a lazy seller dashboard, Fastify API, Postgres, shared Zod contracts. |

---

## 1. Introduction

### 1.1 Purpose

This document specifies what the OpenCart system must do and how well it must do it. It is the
reference for judging whether a change is correct, for reviewing scope, and for onboarding.
Every requirement is written against behaviour that exists in the repository or is explicitly
marked as deferred (§10). Where this document and the code disagree, the code is the defect
report and this document is the intent.

### 1.2 Scope

**In scope.** One web application serving two audiences from a single deployable:

1. A public storefront where shoppers browse a catalogue, keep a bag and wishlist, check out as a
   guest or a signed-in buyer, and track an order.
2. A protected seller dashboard where staff with the owner, admin or support role see business
   state and act on it: orders, products, customers, discounts, money, analytics, content,
   settings, an AI assistant, and help.

**Out of scope for 1.0.** Acquisition of real money (payments are simulated), transactional email
delivery, third-party marketplace channels, native mobile clients, multi-store tenancy, and
localisation beyond INR formatting.

### 1.3 Intended audience and reading guide

| Reader                    | Read                                                     |
| ------------------------- | -------------------------------------------------------- |
| New maintainer            | §2, §3, §9                                               |
| Reviewer of a change      | The FR table for the touched module (§3), plus NFRs (§4) |
| QA                        | §3, §8, §9                                               |
| Product                   | §1, §2, §10                                              |
| Security / privacy review | §4.2, §6.4, §7                                           |

### 1.4 Definitions

| Term            | Meaning                                                                                                  |
| --------------- | -------------------------------------------------------------------------------------------------------- |
| Storefront      | Public buyer-facing surface of the SPA (`frontend/src/pages/**`).                                        |
| Dashboard       | Seller back office, mounted inside the same SPA at `/admin/*` and lazy-loaded (`frontend/src/admin/**`). |
| Buyer           | Account with role `customer`. E-commerce customer record (`customers` table) is separate.                |
| Seller roles    | `owner` > `admin` > `support`, ranked; `support` is the floor for dashboard access.                      |
| Segment         | Commercial class of a customer: retailer, distributor, wholesaler.                                       |
| Order status    | One of `pending_payment`, `paid`, `shipped`, `delivered`, `cancelled`, `refunded`.                       |
| Transition      | Permitted status change, defined once in `shared/src/domain.ts`.                                         |
| Invoice         | Billing document derived from an order (`invoices`).                                                     |
| Transaction     | Money movement row (`transactions`), readable in finances.                                               |
| Preset          | Reporting window: `7d`, `30d`, `90d`, `12m`.                                                             |
| Widget          | Movable card on the dashboard overview, listed by `widget-catalog.tsx`.                                  |
| Public contract | Zod schema or domain type exported from the `shared` package.                                            |

### 1.5 Requirements conventions

- **Identifiers.** `FR-<module>.<n>` functional, `NFR-<n>` non-functional, `DR-<n>` data,
  `EXT-<n>` external interface, `DE-<n>` deferred.
- **Priority.** _Must_ (release-blocking), _Should_ (expected, degraded experience without it),
  _Could_ (nice to have).
- **Verification.** _T_ automated test, _D_ demonstration in a running system, _I_ inspection of
  the implementation, _A_ analysis.

### 1.6 References

- ISO/IEC/IEEE 29148:2018 (requirements engineering) — structure of this document.
- WCAG 2.2 AA — accessibility target (§4.3).
- Repository: `README.md` (layout, run instructions), `docs/admin-merge.md` (why the dashboard
  lives inside the storefront), `docs/motion-review.md` (motion audit and its open findings),
  `.agents/skills/better-motion/SKILL.md` and `.agents/skills/better-writing/SKILL.md` (house
  conventions for motion and copy).

---

## 2. Overall description

### 2.1 Product perspective

OpenCart is a self-contained three-tier system. There is exactly one browser application, one API,
and one relational database.

```mermaid
flowchart LR
  subgraph Browser
    B[Buyer sessions]
    S[Seller sessions]
  end
  SPA["Vite SPA :5173<br/>storefront + /admin/*"]
  API["Fastify API :4000<br/>/api/auth/* · /api/* · /api/store/*"]
  DB[("Postgres 16<br/>Drizzle schema")]
  AI[["Gemini API<br/>(optional)"]]

  B --> SPA
  S --> SPA
  SPA -->|fetch, cookies| API
  API --> DB
  API -.->|GEMINI_API_KEY| AI
```

The dashboard is not a separate application: `/admin/*` is a lazy route subtree of the storefront
bundle, sharing one dev server, one build, and one origin (`docs/admin-merge.md`). The dashboard
theme is scoped to `.admin-shell`, so admin tokens never leak into storefront pages.

### 2.2 Major capabilities

| #   | Capability                                                                                 | Primary surface                                                        |
| --- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| 1   | Catalogue browsing, search and product detail with reviews                                 | `/`, `/shop`, `/shop/:category`, `/product/:slug`                      |
| 2   | Bag and wishlist with guest persistence and sign-in merge                                  | `/cart`, header drawer, wishlist service                               |
| 3   | Guest and buyer checkout with coupons, shipping choice and simulated payment               | `/checkout`, `/order/:orderNo`                                         |
| 4   | Accounts: sign up / sign in / sign out, buyer vs seller routing, addresses, reviews        | `/login`, `/signup`, `/account`                                        |
| 5   | Seller operations: orders, fulfilment, refunds, products, customers, discounts             | `/admin/**`                                                            |
| 6   | Money and measurement: invoices, transactions, sales reports, tax, analytics               | `/admin/finances/*`, `/admin/analytics`                                |
| 7   | Store administration: content pages, settings, team, audit, export, AI assistant, help     | `/admin/content`, `/admin/settings`, `/admin/assistant`, `/admin/help` |
| 8   | Cross-cutting shell: role-gated navigation, ⌘K palette, notification feed, theming, motion | AppShell, Topbar, Sidebar                                              |

### 2.3 User classes and characteristics

| Class         | Role value   | Technical skill | What they need                                                     | Frequency  |
| ------------- | ------------ | --------------- | ------------------------------------------------------------------ | ---------- |
| Shopper       | none (guest) | Low             | Browse, bag, checkout without an account                           | Occasional |
| Buyer         | `customer`   | Low             | Order history, addresses, wishlist, reviews                        | Occasional |
| Support agent | `support`    | Medium          | Orders, customer context, help articles                            | Daily      |
| Store admin   | `admin`      | Medium          | Full catalogue, money, analytics, content, discounts               | Daily      |
| Store owner   | `owner`      | Medium          | Everything an admin sees, plus team roles and destructive settings | Weekly     |

### 2.4 Operating environment

- **Client:** evergreen browsers with ES2022 and `localStorage`; desktop-first dashboard, responsive
  storefront. No server-side rendering, no cookies beyond the auth session.
- **Server:** Bun runtime executing TypeScript directly (`bun src/index.ts`); Fastify 5.
- **Data:** PostgreSQL 16 (`postgres:16-alpine` in both compose files).
- **Development ports:** SPA `5173`, API `4000`, test database `5433`.
- **Production:** `docker compose` stack of `web` (nginx, port 80), `api`, `db`, and a one-shot
  `seed` service.

### 2.5 Design and implementation constraints

1. **One origin.** The SPA and API are same-origin in production; nginx proxies `/api/` to the API
   service. Development relies on CORS with credentials against an explicit allowlist.
2. **Contracts are shared.** Request and response shapes live in the `shared` package as Zod
   schemas and domain types, consumed by both sides. Duplicating a contract in `frontend` or
   `backend` separately is a defect.
3. **Strict typing.** `strict` and `noUncheckedIndexedAccess` are on for all workspaces; a
   production build runs `tsc --noEmit` before bundling.
4. **Server is the authority.** Role checks exist in the UI for navigation, and again on every
   protected API route; the UI check is never the only gate.
5. **Money is integer minor units.** All amounts are `*_cents` integers; formatting happens at the
   edge through `shared/src/money.ts` (`Intl.NumberFormat`, INR defaults, zero fraction digits).
6. **Products are archived, not deleted.** Orders reference product rows, so removal is an
   `archived` status.
7. **State that outlives a page load** is either server state in Postgres or one of the documented
   client keys in §6.5. Nothing is stored in memory across reloads.
8. **Motion uses the project's Motion dependency**, gated by `prefers-reduced-motion` for new work
   (see §10 for the outstanding gaps).

### 2.6 Assumptions and dependencies

| #   | Assumption / dependency                                                       | Impact if false                                                                    |
| --- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| A1  | A PostgreSQL database is reachable at `DATABASE_URL` and migrations have run. | API fails to boot; the UI shows query errors.                                      |
| A2  | `BETTER_AUTH_SECRET` is set to a stable value.                                | Sessions are invalidated on every restart, or auth refuses to start.               |
| A3  | Seed data (`bun run seed`) has been applied for demo use.                     | Empty catalogue and dashboards; no demo logins.                                    |
| A4  | `GEMINI_API_KEY` is optional.                                                 | AI assistant reports "not configured" and every AI endpoint returns a clear error. |
| A5  | The browser grants clipboard write permission.                                | "Copy diagnostics" reports a failure instead of claiming success.                  |
| A6  | The client clock is roughly correct.                                          | Relative timestamps and report presets drift.                                      |
| A7  | `localStorage` is available.                                                  | Bag, wishlist, theme, dashboard layout and notification state reset per page load. |

---

## 3. Functional requirements

Each module below states its implementation map (routes, endpoints, key files) and then the
requirements. The API base path is `/api`; storefront endpoints are under `/api/store`.

### FR-1 Catalogue and product discovery

_Implementation:_ `frontend/src/pages/{home,shop,product,page-view,not-found}-page.tsx`,
`GET /api/store/catalog`, `GET /api/store/products/:slug`, `GET /api/store/products/:slug/reviews`,
`GET /api/store/pages`, `GET /api/store/pages/:slug`.

| ID     | Requirement                                                                                                                                                                      | Priority | Verification |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| FR-1.1 | The home page shall present the store identity, categories and a curated product selection drawn from the catalogue API.                                                         | Must     | D            |
| FR-1.2 | The shop page shall list products with pagination and category filtering, and shall expose category routes at `/shop/:category`.                                                 | Must     | T, D         |
| FR-1.3 | The catalogue response shall include facets — total count, on-sale, in-stock and top-rated counts — for display alongside the listing.                                           | Should   | T            |
| FR-1.4 | A product page shall show images, price, stock state, description, related products and published reviews for the slug, and shall return the not-found page for an unknown slug. | Must     | T, D         |
| FR-1.5 | Content pages authored in the dashboard shall render publicly at `/pages/:slug`.                                                                                                 | Must     | T, D         |
| FR-1.6 | Unknown routes shall render the storefront not-found page rather than a blank screen.                                                                                            | Must     | D            |
| FR-1.7 | The footer shall accept a newsletter subscription through `POST /api/store/newsletter`, reporting success or failure to the shopper.                                             | Could    | T            |

### FR-2 Bag and wishlist

_Implementation:_ `frontend/src/stores/cart-store.tsx`, `frontend/src/utils/wishlist-storage.ts`,
`frontend/src/hooks/use-wishlist.ts`, `POST/DELETE /api/account/wishlist*`.

| ID     | Requirement                                                                                           | Priority | Verification |
| ------ | ----------------------------------------------------------------------------------------------------- | -------- | ------------ |
| FR-2.1 | The bag shall persist across reloads for guests and buyers, storing product id and quantity per line. | Must     | T            |
| FR-2.2 | Quantity per line shall be limited to 1–20, matching the checkout contract.                           | Must     | T            |
| FR-2.3 | The header shall expose the bag as a drawer with line items, totals and a route to checkout.          | Must     | D            |
| FR-2.4 | The wishlist shall persist for guests locally and merge into the buyer's server wishlist on sign-in.  | Should   | T            |
| FR-2.5 | Wishlist and bag state shall never require a session to be usable.                                    | Must     | I            |

### FR-3 Checkout and order placement

_Implementation:_ `frontend/src/pages/checkout-page.tsx`, `confirmation-page.tsx`,
`shared/src/storefront.ts` (`checkoutSchema`), `POST /api/store/coupons/validate`,
`POST /api/store/orders`, `POST /api/store/orders/:orderNo/pay`, `GET /api/store/orders/:orderNo`.

| ID     | Requirement                                                                                                                                                                   | Priority | Verification |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| FR-3.1 | Checkout shall accept a customer block (name, email, optional phone), a full address, 1–40 line items, shipping method, payment method, optional coupon, gift note and notes. | Must     | T            |
| FR-3.2 | Invalid input shall be rejected with field-level issues, and the UI shall surface them next to the offending field.                                                           | Must     | T, D         |
| FR-3.3 | Coupons shall be validated before order creation and the discount shall be applied to the order total.                                                                        | Must     | T            |
| FR-3.4 | Shipping shall offer standard delivery at a flat ₹99, waived when the subtotal reaches ₹1,499, and express delivery at ₹149.                                                  | Must     | T            |
| FR-3.5 | Payment shall offer UPI, card and cash on delivery, and shall be simulated: an order is created `pending_payment` and moves to `paid` through the pay endpoint.               | Must     | T, D         |
| FR-3.6 | Order creation shall honour an idempotency key so a repeated submission does not create a second order.                                                                       | Should   | T            |
| FR-3.7 | The confirmation page shall show the placed order's number, totals and status for the token returned at checkout.                                                             | Must     | D            |
| FR-3.8 | Stock shall be decremented at order time, and an order for unavailable quantity shall be rejected.                                                                            | Must     | T            |

### FR-4 Accounts and authentication

_Implementation:_ `backend/src/auth.ts`, `backend/src/routes/account.ts`,
`frontend/src/pages/{login-page,account-page}.tsx`, `frontend/src/services/auth-client.ts`.

| ID     | Requirement                                                                                                                                                      | Priority | Verification |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| FR-4.1 | The system shall support email/password sign-up and sign-in through Better Auth mounted at `/api/auth/*`.                                                        | Must     | T            |
| FR-4.2 | Passwords shall be at least 8 characters.                                                                                                                        | Must     | T            |
| FR-4.3 | Sign-up shall accept an intent of `seller` or `buyer`; `seller` maps to `owner`, anything else to `customer`, and no other self-assigned role shall be honoured. | Must     | T            |
| FR-4.4 | Sessions shall live in an HTTP-only cookie for 8 hours, refreshed at most hourly, with a 5-minute cookie cache.                                                  | Must     | I            |
| FR-4.5 | Buyer sessions shall be offered buyer-only surfaces; a buyer who reaches `/admin` shall be redirected to the storefront, and a signed-out visitor to `/login`.   | Must     | T, D         |
| FR-4.6 | A buyer shall be able to maintain profile, addresses and reviews through `/api/account*`.                                                                        | Must     | T            |

### FR-5 Dashboard shell and navigation

_Implementation:_ `frontend/src/admin/app.tsx`, `components/layout/{app-shell,sidebar,topbar}.tsx`,
`components/layout/command-palette.tsx`, `constants/nav.ts`, `stores/ui-store.ts`.

| ID     | Requirement                                                                                                                                               | Priority | Verification |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| FR-5.1 | `/admin/*` shall load as a lazy chunk behind a loading state, and shall be inaccessible without a seller session.                                         | Must     | T, D         |
| FR-5.2 | Navigation shall be grouped — main, secondary, footer — and each entry shall declare a minimum role; entries above the session's role shall not render.   | Must     | T, D         |
| FR-5.3 | The sidebar shall collapse to an icon rail on desktop and open as a drawer under the `lg` breakpoint, persisting the collapsed preference.                | Must     | D            |
| FR-5.4 | Finances shall render as a tree (Invoices, Transactions, Reports) that opens with a staggered reveal and closes in reverse order.                         | Should   | D            |
| FR-5.5 | ⌘K / Ctrl+K shall open a command palette that filters the dashboard pages and navigates to the chosen one, with arrow-key and Enter handling.             | Should   | D            |
| FR-5.6 | The top bar shall offer theme switching (light/dark, persisted), the notification feed, and an account menu that signs out.                               | Must     | D            |
| FR-5.7 | The dashboard theme shall be scoped to `.admin-shell` so storefront tokens are unaffected.                                                                | Must     | I            |
| FR-5.8 | Every dashboard route shall be reachable only when the role gate for that page passes; a direct URL to a higher-role page shall redirect to the overview. | Must     | T            |

### FR-6 Dashboard overview

_Implementation:_ `frontend/src/admin/pages/dashboard-page.tsx`,
`features/dashboard/**`, `GET /api/dashboard/summary`.

| ID     | Requirement                                                                                                         | Priority | Verification |
| ------ | ------------------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| FR-6.1 | The overview shall show headline metrics (revenue, orders, visitors, conversion-type KPIs) for the selected window. | Must     | D            |
| FR-6.2 | The overview shall chart revenue/orders over time, best sellers, and repeat-customer rate.                          | Should   | D            |
| FR-6.3 | Widgets shall be addable from a catalogue drawer and removable, with the layout persisted per browser.              | Should   | D            |
| FR-6.4 | Widgets shall be reorderable by drag, and the order shall persist.                                                  | Could    | D            |
| FR-6.5 | Charts shall render from API data rather than static fixtures, and shall show a loading and an empty state.         | Must     | D            |

### FR-7 Order management

_Implementation:_ `frontend/src/admin/pages/{orders-page,order-detail-page}.tsx`,
`GET /api/orders`, `GET /api/orders/open-count`, `GET /api/orders/:id`,
`PATCH /api/orders/:id/status`, `PATCH /api/orders/:id/refund`.

| ID     | Requirement                                                                                                                                | Priority | Verification |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ------------ |
| FR-7.1 | The order list shall support text search, filtering by status, payment status, channel and date range, and pagination.                     | Must     | D            |
| FR-7.2 | The navigation badge shall show the count of orders awaiting action, sourced from `open-count`.                                            | Should   | T, D         |
| FR-7.3 | The detail view shall show customer, address, line items, totals, payment state and the order event timeline.                              | Must     | T, D         |
| FR-7.4 | Status changes shall be restricted to the transitions declared in `ORDER_TRANSITIONS`; an illegal transition shall be rejected by the API. | Must     | T            |
| FR-7.5 | A refund shall record an amount and a reason, update payment state (`refunded` or `partially_refunded`), and append an audit entry.        | Must     | T            |
| FR-7.6 | Every status change shall append an `order_events` row visible in the timeline.                                                            | Must     | T            |

### FR-8 Products and categories

_Implementation:_ `frontend/src/admin/pages/products-page.tsx`, `GET/POST/PATCH /api/products*`,
`POST /api/products/:id/archive`, `GET /api/categories`.

| ID     | Requirement                                                                                                                             | Priority | Verification |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| FR-8.1 | The product list shall support search, status filter (`draft`, `active`, `archived`) and sorting by name, created date, price or stock. | Must     | T, D         |
| FR-8.2 | Creating and editing a product shall validate name, SKU, price, stock, category and status against the shared schema.                   | Must     | T            |
| FR-8.3 | Price shall be stored in minor units and displayed with INR formatting.                                                                 | Must     | T            |
| FR-8.4 | Removing a product shall archive it; archived products remain referenced by historical orders and disappear from the storefront.        | Must     | T            |
| FR-8.5 | Stock below the configured threshold shall be surfaced as low stock in list and dashboard signals.                                      | Should   | D            |
| FR-8.6 | Product management shall require the `admin` role or higher.                                                                            | Must     | T            |

### FR-9 Customers

_Implementation:_ `frontend/src/admin/pages/{customers-page,customer-detail-page}.tsx`,
`GET/PATCH /api/customers*`, `POST /api/customers/:id/anonymise`.

| ID     | Requirement                                                                                                                                     | Priority | Verification |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| FR-9.1 | The customer list shall show identity, segment, order count and lifetime spend, filterable by segment.                                          | Must     | T, D         |
| FR-9.2 | The detail view shall show the customer's orders and totals, and allow editing of segment and notes.                                            | Must     | D            |
| FR-9.3 | Anonymising a customer shall irreversibly remove personal identifiers while preserving aggregate order history, and shall write an audit entry. | Should   | T            |
| FR-9.4 | The customer list shall be readable by `support`, writable by `admin` and above.                                                                | Must     | T            |

### FR-10 Discounts

_Implementation:_ `frontend/src/admin/pages/discounts-page.tsx`,
`GET/POST/PATCH/DELETE /api/discounts*`, `GET /api/discounts/summary`,
`GET /api/discounts/available`, `POST /api/store/coupons/validate`.

| ID      | Requirement                                                                                                                                                     | Priority | Verification |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| FR-10.1 | A discount shall support type `percent`, `fixed` or `free_shipping`, a value, a minimum spend, a usage limit, a per-customer limit and a first-order-only flag. | Must     | T            |
| FR-10.2 | A discount shall carry a scope of `all`, `products` or `categories`, and a validity window (`startsAt`, optional `endsAt`).                                     | Must     | T            |
| FR-10.3 | Discount codes shall be unique and case-normalised before comparison.                                                                                           | Must     | T            |
| FR-10.4 | A code shall only apply when enabled, inside its window, under its limits, and eligible for the basket; otherwise the checkout shall report why.                | Must     | T            |
| FR-10.5 | The page shall summarise redemptions and expose an "available" list for the checkout.                                                                           | Should   | T, D         |
| FR-10.6 | Discount management shall require `admin` or above.                                                                                                             | Must     | T            |

### FR-11 Finances

_Implementation:_ `frontend/src/admin/pages/{invoices-page,invoice-page,transactions-page,reports-page}.tsx`,
`GET /api/invoices`, `GET /api/invoices/:id`, `GET /api/transactions`,
`GET /api/reports/sales`, `GET /api/finances/summary`, `GET /api/finances/tax`.

| ID      | Requirement                                                                                                         | Priority | Verification |
| ------- | ------------------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| FR-11.1 | Invoices shall be listable with a status filter (`open`, `paid`, `void`, `refunded`) and openable individually.     | Must     | D            |
| FR-11.2 | An invoice shall render the order's line items, tax and totals from stored data, and be printable from the browser. | Should   | D            |
| FR-11.3 | Transactions shall be listable with amount, provider, status and reference to the order.                            | Must     | D            |
| FR-11.4 | The sales report shall aggregate revenue and order counts over the `7d`, `30d`, `90d` and `12m` presets.            | Must     | T            |
| FR-11.5 | A tax report shall break down collected tax by period.                                                              | Should   | T            |
| FR-11.6 | Finances shall require `admin` or above.                                                                            | Must     | T            |

### FR-12 Analytics

_Implementation:_ `frontend/src/admin/pages/analytics-page.tsx`,
`GET /api/analytics/{traffic,funnel,cohorts,top-products}`.

| ID      | Requirement                                                                                                    | Priority | Verification |
| ------- | -------------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| FR-12.1 | Traffic shall be charted over the selected window with source breakdown.                                       | Must     | D            |
| FR-12.2 | A conversion funnel shall show visit → product view → add to bag → checkout → paid with step conversion rates. | Should   | D            |
| FR-12.3 | Cohorts shall show retention by acquisition period.                                                            | Could    | D            |
| FR-12.4 | Top products shall be ranked by revenue and units for the window.                                              | Should   | D            |
| FR-12.5 | Analytics shall require `admin` or above.                                                                      | Must     | T            |

### FR-13 Content

_Implementation:_ `frontend/src/admin/pages/content-page.tsx`,
`GET/POST/PATCH/DELETE /api/content*`, `GET /api/content/counts`, public `GET /api/store/pages*`.

| ID      | Requirement                                                                               | Priority | Verification |
| ------- | ----------------------------------------------------------------------------------------- | -------- | ------------ |
| FR-13.1 | Content shall support kind `page` or `post` and status `draft` or `published`.            | Must     | T            |
| FR-13.2 | Slugs shall be unique across content and used as the public address under `/pages/:slug`. | Must     | T            |
| FR-13.3 | The list shall filter by kind and status and show counts.                                 | Should   | D, T         |
| FR-13.4 | Only published content shall be served publicly.                                          | Must     | T            |
| FR-13.5 | Content management shall require `admin` or above.                                        | Must     | T            |

### FR-14 Settings

_Implementation:_ `frontend/src/admin/pages/settings-page.tsx`, `GET/PATCH /api/settings`,
`GET /api/team`, `PATCH /api/team/:id`, `GET /api/audit`, `GET /api/settings/export`.

| ID      | Requirement                                                                                           | Priority | Verification |
| ------- | ----------------------------------------------------------------------------------------------------- | -------- | ------------ |
| FR-14.1 | Settings shall cover store profile (name, contact email, phone, domain, custom domain).               | Must     | T, D         |
| FR-14.2 | Notification preferences shall be toggleable per event (new order, low stock, refund, weekly digest). | Should   | T            |
| FR-14.3 | Tax rates shall be editable per region and applied at checkout for the matching shipping region.      | Should   | T            |
| FR-14.4 | Team management shall list members with roles, and only an `owner` may change a role.                 | Must     | T            |
| FR-14.5 | The activity log shall list audit entries with actor, action, target and timestamp.                   | Should   | T, D         |
| FR-14.6 | Data export shall produce a JSON manifest of counts and store settings.                               | Should   | T            |
| FR-14.7 | Settings shall require `admin` or above; the danger zone shall require `owner`.                       | Must     | T            |

### FR-15 AI assistant

_Implementation:_ `frontend/src/admin/pages/assistant-page.tsx`, `backend/src/lib/ai.ts`,
`GET /api/ai/status`, `POST /api/ai/{chat,seo,fraud,ads,feedback}`, `GET /api/ai/{history,usage}`.

| ID      | Requirement                                                                                                                            | Priority | Verification |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| FR-15.1 | The assistant shall report whether the server has a usable AI key before offering actions.                                             | Must     | T, D         |
| FR-15.2 | Chat responses shall be persisted as messages and listed on return.                                                                    | Should   | T            |
| FR-15.3 | SEO copy, ad copy and fraud-check actions shall exist and shall degrade with an explicit error when AI is unconfigured or unavailable. | Should   | T            |
| FR-15.4 | Generated copy shall be reviewable before it is applied to a product or content record.                                                | Should   | D            |
| FR-15.5 | Usage shall be readable so an operator can see consumption.                                                                            | Could    | T            |

### FR-16 Help and support

_Implementation:_ `frontend/src/admin/pages/help-page.tsx`, `GET /api/health`.

| ID      | Requirement                                                                                                                                                               | Priority | Verification |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| FR-16.1 | Help shall present searchable FAQ articles filtered as the operator types.                                                                                                | Should   | D            |
| FR-16.2 | Help shall show live API health, polled at most every 30 seconds.                                                                                                         | Should   | D            |
| FR-16.3 | "Copy diagnostics" shall copy a JSON blob (app, version, API status, user agent, viewport, theme, timestamp) and confirm visibly, including swapping its icon to a check. | Should   | D            |
| FR-16.4 | A failed clipboard write shall be reported as a failure, never as success.                                                                                                | Must     | D            |
| FR-16.5 | The contact form shall require a short message and confirm submission.                                                                                                    | Could    | D            |

### FR-17 Notification feed

_Implementation:_ `frontend/src/admin/components/layout/notifications-popover.tsx`,
`frontend/src/admin/stores/notifications-store.ts`.

| ID      | Requirement                                                                                     | Priority | Verification |
| ------- | ----------------------------------------------------------------------------------------------- | -------- | ------------ |
| FR-17.1 | The bell shall show an unread indicator and an accessible unread count.                         | Must     | D            |
| FR-17.2 | Each notification shall support mark-read and mark-unread and dismissal.                        | Should   | D            |
| FR-17.3 | The feed shall support marking all read, clearing all, and undoing a clear.                     | Should   | D            |
| FR-17.4 | The feed shall filter between all and unread, and opening an item shall navigate to its record. | Should   | D            |
| FR-17.5 | Read, dismissed and cleared state shall persist across reloads for the browser.                 | Could    | D            |

### FR-19 Image storage and delivery

_Implementation:_ `backend/src/services/{storage,media}.service.ts`,
`backend/src/controllers/{media,products}.controller.ts`, `backend/src/scripts/media-sync.ts`,
`frontend/src/admin/features/products/components/product-form-sheet.tsx`, `docs/images.md`.

| ID      | Requirement                                                                                                                                                                                                                         | Priority | Verification |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| FR-19.1 | Image bytes shall live in an S3-compatible object store (Cloudflare R2, MinIO) or, when no bucket is configured, on local disk; the database shall store an object key (`products.image_key`, `categories.image_key`), never a URL. | Must     | T            |
| FR-19.2 | Object keys shall be content-addressed — `products/<slug>-<hash>.<ext>` — so replacing an image produces a new key and no cache invalidation is needed.                                                                             | Must     | T            |
| FR-19.3 | Uploading a product image shall accept JPEG, PNG, WebP or AVIF identified by magic bytes, reject anything else with `415`, reject files above 5 MB with `413`, and require the `admin` role.                                        | Must     | T            |
| FR-19.4 | Replacing or removing an image shall delete the previous object; removal shall clear the key.                                                                                                                                       | Should   | T            |
| FR-19.5 | Delivered URLs shall be produced in one place: an Imaginary resize URL (`width`, `type=webp`, `quality`, `stripmeta`) when `MEDIA_ORIGIN` is set, otherwise the raw object path.                                                    | Must     | T            |
| FR-19.6 | API payloads shall carry `imageUrl` and an `imageSrcSet` (320/640/960/1280 widths); storefront and dashboard images shall render with `srcset`/`sizes` and lazy loading.                                                            | Must     | D            |
| FR-19.7 | Original objects shall be served only through `GET /api/media/files/<key>` with immutable cache headers; the bucket itself shall remain private, and Imaginary shall fetch only from the configured source origin.                  | Must     | T, I         |
| FR-19.8 | Rows without an image key or legacy URL shall render the generated placeholder art, never a broken image.                                                                                                                           | Must     | D            |

### FR-18 Application programming interface

| ID      | Requirement                                                                                                                                     | Priority | Verification |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| FR-18.1 | Every mutating endpoint shall validate its body with a shared Zod schema and reject invalid input with `422` and per-field issues.              | Must     | T            |
| FR-18.2 | Protected endpoints shall require a session and the route's minimum role, answering `401` when unauthenticated and `403` when under-privileged. | Must     | T            |
| FR-18.3 | Errors shall use one envelope: `{ "error": { "message": string, "issues"?: Issue[] } }`.                                                        | Must     | T            |
| FR-18.4 | CORS shall allow credentialed requests only from the configured origins (dev ports included in development only).                               | Must     | I            |
| FR-18.5 | The API shall serve `robots.txt` and `sitemap.xml` for the storefront domain.                                                                   | Could    | T            |

---

## 4. Non-functional requirements

### 4.1 Performance

| ID      | Requirement                                                                                                                     | Target                                                       | Verification |
| ------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ------------ |
| NFR-1.1 | The dashboard shall be delivered as a lazily loaded chunk so storefront visitors never download it.                             | Admin code absent from the first paint path                  | I, A         |
| NFR-1.2 | A dashboard route shall become interactive from a warm cache within 1 s on a desktop connection.                                | ≤ 1 s                                                        | A, D         |
| NFR-1.3 | Read endpoints shall answer within 300 ms at p95 for the seeded dataset (≈120 days of orders).                                  | ≤ 300 ms                                                     | A            |
| NFR-1.4 | Client caching shall avoid refetching unchanged data on navigation: query results are cached and stale times are set per query. | No repeat request on back-navigation within the stale window | I            |
| NFR-1.5 | Initial payload shall stay under the documented chunk-size warning threshold or be split so a single chunk does not exceed it.  | Currently one 1.28 MB app chunk — a split is deferred (DE-3) | A            |

### 4.2 Security

| ID      | Requirement                                                                                                                              | Priority | Verification |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| NFR-2.1 | Sessions shall be HTTP-only cookies, never tokens in `localStorage`.                                                                     | Must     | I            |
| NFR-2.2 | Passwords shall be hashed by Better Auth; the application shall never store or log plaintext.                                            | Must     | I            |
| NFR-2.3 | Role checks shall be enforced server-side on every protected route, independent of UI gating.                                            | Must     | T            |
| NFR-2.4 | Self-service sign-up shall not be able to grant `owner`, `admin` or `support`.                                                           | Must     | T            |
| NFR-2.5 | All SQL shall go through Drizzle's parameterised builder; string-concatenated SQL is prohibited.                                         | Must     | I, T         |
| NFR-2.6 | Secrets shall be read from environment variables only, and the API shall refuse to boot without `DATABASE_URL` and `BETTER_AUTH_SECRET`. | Must     | I            |
| NFR-2.7 | Error responses shall not leak stack traces or SQL text to clients.                                                                      | Must     | I            |
| NFR-2.8 | The static host shall send `X-Content-Type-Options: nosniff`, cache hashed assets immutably, and never cache `index.html`.               | Must     | I            |

### 4.3 Accessibility and motion

| ID      | Requirement                                                                                                                                                                                        | Priority | Verification |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| NFR-3.1 | Colour contrast for text and controls shall meet WCAG 2.2 AA in both themes.                                                                                                                       | Must     | A            |
| NFR-3.2 | Every interactive element shall be reachable by keyboard with a visible focus indicator.                                                                                                           | Must     | D            |
| NFR-3.3 | Icon-only controls shall carry an accessible name naming the action, not the glyph.                                                                                                                | Must     | I            |
| NFR-3.4 | Motion shall respect `prefers-reduced-motion`: travel, scale and blur drop out and only opacity changes remain. New motion implements this; older surfaces are tracked in `docs/motion-review.md`. | Must     | I, D         |
| NFR-3.5 | No state change shall be communicated by motion alone; a static cue (icon, colour or label) shall accompany it.                                                                                    | Must     | I            |
| NFR-3.6 | Destructive actions shall be explicit and reversible where the cost of a mistake is high (clear-all offers undo).                                                                                  | Should   | D            |

### 4.4 Usability

| ID      | Requirement                                                                                                                      | Priority | Verification |
| ------- | -------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| NFR-4.1 | Every list and table shall define loading, empty and error states.                                                               | Must     | D            |
| NFR-4.2 | Money shall be formatted through `Intl.NumberFormat` in the product currency; raw minor units shall never be displayed.          | Must     | T            |
| NFR-4.3 | Interface copy shall be sentence case, verb-first on buttons, and consistent with the vocabulary in §1.4.                        | Should   | I            |
| NFR-4.4 | Feedback for actions shall appear as a transient toast (success or failure), not a blocking modal, unless data loss is possible. | Should   | D            |
| NFR-4.5 | The dashboard shall remain usable from 1024 px up; the storefront shall remain usable from 360 px up.                            | Must     | D            |

### 4.5 Reliability and integrity

| ID      | Requirement                                                                                           | Priority | Verification |
| ------- | ----------------------------------------------------------------------------------------------------- | -------- | ------------ |
| NFR-5.1 | Order creation shall be idempotent for a repeated submission carrying the same idempotency key.       | Must     | T            |
| NFR-5.2 | Status changes shall be validated against the state machine, so no order reaches an impossible state. | Must     | T            |
| NFR-5.3 | Money-affecting changes (refund, status, settings) shall leave an audit entry.                        | Must     | T            |
| NFR-5.4 | Migrations shall be applied before the API serves traffic in the container stack.                     | Must     | I            |
| NFR-5.5 | The API shall answer `GET /api/health` with status and uptime, usable as a container health probe.    | Must     | T            |
| NFR-5.6 | Seeding shall be repeatable without duplicating history.                                              | Should   | I            |

### 4.6 Maintainability and quality gates

| ID      | Requirement                                                                                                                                                         | Priority | Verification |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| NFR-6.1 | All workspaces shall typecheck under `strict` + `noUncheckedIndexedAccess`.                                                                                         | Must     | T            |
| NFR-6.2 | Formatting shall be enforced by Prettier (with Tailwind class sorting and import sorting) via `bun run lint`.                                                       | Must     | T            |
| NFR-6.3 | Pure logic (money, shipping, schemas, domain transitions, storage) shall have unit tests in its own workspace.                                                      | Must     | T            |
| NFR-6.4 | API behaviour (auth, checkout, orders, products, discounts, content, settings, customers, addresses, reviews) shall have integration tests against a real Postgres. | Must     | T            |
| NFR-6.5 | Frontend behaviour with non-trivial state (bag store, wishlist hook, API client, toast) shall have unit tests under jsdom.                                          | Should   | T            |
| NFR-6.6 | Contracts shall live in `shared` and be imported, never redefined per app.                                                                                          | Must     | I            |

### 4.7 Portability and deployment

| ID      | Requirement                                                                                             | Priority | Verification |
| ------- | ------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| NFR-7.1 | `docker compose up` shall produce a working stack: `web` (nginx), `api`, `db`, plus a seed service.     | Must     | D            |
| NFR-7.2 | Configuration shall be environment-driven; no host name, port or secret shall be baked into the bundle. | Must     | I            |
| NFR-7.3 | The test database shall run from `compose.test.yaml` on port 5433 and be disposable.                    | Must     | I            |

### 4.8 Observability

| ID      | Requirement                                                                                   | Priority | Verification |
| ------- | --------------------------------------------------------------------------------------------- | -------- | ------------ |
| NFR-8.1 | The API shall log at `info` in development and `warn` in production via the Fastify logger.   | Must     | I            |
| NFR-8.2 | Business-significant changes shall be reconstructible from `audit_log` and `order_events`.    | Should   | T            |
| NFR-8.3 | The dashboard shall surface API health so an operator notices an outage without reading logs. | Should   | D            |

---

## 5. External interface requirements

### 5.1 User interfaces

Storefront routes: `/`, `/shop`, `/shop/:category`, `/product/:slug`, `/cart`, `/checkout`,
`/order/:orderNo`, `/pages/:slug`, `/account`, `/login`, `/signup`, and a not-found fallback.

Dashboard routes (all inside `/admin`, behind `AppShell`): index (overview), `orders`,
`orders/:id`, `products`, `customers`, `customers/:id`, `content`, `finances/invoices`,
`finances/invoices/:id`, `finances/transactions`, `finances/reports`, `analytics`, `assistant`,
`discounts`, `settings`, `help`. Unknown dashboard routes redirect to the overview.

Shared shell: collapsible sidebar, top bar with global search (⌘K), theme switch, notification
feed, account menu. The dashboard's visual tokens are scoped to `.admin-shell`.

### 5.2 API surface

All responses are JSON. Admin endpoints require a seller session; store endpoints are public unless
noted.

| Group          | Endpoints                                                                                                                                                                                                                                                                                                                                               |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth           | `/api/auth/*` (Better Auth: sign-up, sign-in, sign-out, session)                                                                                                                                                                                                                                                                                        |
| Session        | `GET /api/me`, `GET /api/health`, `GET /robots.txt`, `GET /sitemap.xml`                                                                                                                                                                                                                                                                                 |
| Dashboard      | `GET /api/dashboard/summary`                                                                                                                                                                                                                                                                                                                            |
| Orders         | `GET /api/orders`, `GET /api/orders/open-count`, `GET /api/orders/:id`, `PATCH /api/orders/:id/status`, `PATCH /api/orders/:id/refund`                                                                                                                                                                                                                  |
| Products       | `GET /api/products`, `GET /api/products/:id`, `GET /api/categories`, `POST /api/products`, `PATCH /api/products/:id`, `POST /api/products/:id/archive`, `POST/DELETE /api/products/:id/image`                                                                                                                                                           |
| Customers      | `GET /api/customers`, `GET /api/customers/:id`, `PATCH /api/customers/:id`, `POST /api/customers/:id/anonymise`                                                                                                                                                                                                                                         |
| Discounts      | `GET/POST /api/discounts`, `PATCH/DELETE /api/discounts/:id`, `GET /api/discounts/summary`, `GET /api/discounts/available`                                                                                                                                                                                                                              |
| Finances       | `GET /api/invoices`, `GET /api/invoices/:id`, `GET /api/transactions`, `GET /api/reports/sales`, `GET /api/finances/summary`, `GET /api/finances/tax`                                                                                                                                                                                                   |
| Analytics      | `GET /api/analytics/traffic`, `/funnel`, `/cohorts`, `/top-products`                                                                                                                                                                                                                                                                                    |
| Content        | `GET/POST /api/content`, `GET/PATCH/DELETE /api/content/:id`, `GET /api/content/counts`                                                                                                                                                                                                                                                                 |
| Settings       | `GET/PATCH /api/settings`, `GET /api/team`, `PATCH /api/team/:id`, `GET /api/audit`, `GET /api/settings/export`                                                                                                                                                                                                                                         |
| AI             | `GET /api/ai/status`, `POST /api/ai/{chat,seo,fraud,ads,feedback}`, `GET /api/ai/{history,usage}`                                                                                                                                                                                                                                                       |
| Store (public) | `GET /api/store/catalog`, `GET /api/store/products/:slug`, `GET /api/store/products/:slug/reviews`, `POST /api/store/coupons/validate`, `POST /api/store/orders`, `POST /api/store/orders/:orderNo/pay`, `GET /api/store/orders/:orderNo`, `GET /api/store/pages`, `GET /api/store/pages/:slug`, `POST /api/store/newsletter`, `GET /api/media/files/*` |
| Buyer account  | `GET/PATCH /api/account`, `GET/POST /api/account/wishlist`, `POST /api/account/wishlist/merge`, `DELETE /api/account/wishlist/:productId`, `GET/POST /api/account/addresses`, `PATCH/DELETE /api/account/addresses/:id`, `POST /api/account/reviews`                                                                                                    |

### 5.3 Error and status codes

| Code    | Meaning                                             | Body                             |
| ------- | --------------------------------------------------- | -------------------------------- |
| 200/201 | Success                                             | Resource or `{ ok: true }`       |
| 400     | Malformed request                                   | `{ error: { message } }`         |
| 401     | No session                                          | `{ error: { message } }`         |
| 403     | Session lacks the route's role                      | `{ error: { message } }`         |
| 404     | Unknown record                                      | `{ error: { message } }`         |
| 409     | State conflict (illegal transition, duplicate code) | `{ error: { message } }`         |
| 422     | Schema validation                                   | `{ error: { message, issues } }` |

### 5.4 Communications

Browser → API over HTTPS in production (HTTP locally), credentialed cookies, JSON bodies.
API → Postgres over the compose network. API → Gemini over HTTPS with a server-held key. The
storefront SPA is served with an SPA fallback, and `/api/` is proxied to the API service.

### 5.5 Configuration interface

| Variable                                                                                                          | Required                             | Purpose                                                                                |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------------ | -------------------------------------------------------------------------------------- |
| `DATABASE_URL`                                                                                                    | Yes                                  | Postgres connection string                                                             |
| `BETTER_AUTH_SECRET`                                                                                              | Yes                                  | Session signing key                                                                    |
| `BETTER_AUTH_URL`                                                                                                 | No (default `http://localhost:4000`) | Auth base URL                                                                          |
| `ADMIN_ORIGIN`                                                                                                    | No (default `http://localhost:5173`) | Trusted origin for the SPA                                                             |
| `PORT`, `HOST`                                                                                                    | No (default `4000`, `127.0.0.1`)     | API bind address                                                                       |
| `NODE_ENV`                                                                                                        | No                                   | Enables dev-only trusted ports and log level                                           |
| `COOKIE_SECURE`                                                                                                   | No                                   | Force `Secure` cookies behind TLS                                                      |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`                                                                        | No                                   | Demo seller credentials                                                                |
| `SEED_BUYER_EMAIL` / `SEED_BUYER_PASSWORD`                                                                        | No                                   | Demo buyer credentials                                                                 |
| `GEMINI_API_KEY`                                                                                                  | No                                   | Enables the AI assistant                                                               |
| `MEDIA_ORIGIN`                                                                                                    | No                                   | Base URL for transformed images (Imaginary); empty serves raw objects                  |
| `MEDIA_PUBLIC_ORIGIN`, `MEDIA_SOURCE_ORIGIN`                                                                      | No                                   | Where browsers and Imaginary read originals                                            |
| `MEDIA_S3_ENDPOINT`, `MEDIA_S3_REGION`, `MEDIA_S3_BUCKET`, `MEDIA_S3_ACCESS_KEY_ID`, `MEDIA_S3_SECRET_ACCESS_KEY` | No                                   | S3-compatible object storage; omitted means local disk (`MEDIA_DIR`, default `.media`) |

---

## 6. Data requirements

### 6.1 Entity model

```mermaid
erDiagram
  user ||--o{ session : "has"
  user ||--o{ account : "links"
  categories ||--o{ products : "groups"
  customers ||--o{ orders : "places"
  customers ||--o{ addresses : "keeps"
  customers ||--o{ wishlist_items : "saves"
  customers ||--o{ reviews : "writes"
  products ||--o{ order_items : "sold as"
  products ||--o{ wishlist_items : "saved in"
  products ||--o{ reviews : "receives"
  orders ||--o{ order_items : "contains"
  orders ||--o{ order_events : "logs"
  orders ||--o{ transactions : "settles"
  orders ||--o{ invoices : "bills"
```

### 6.2 Entities

| Entity                                       | Purpose                                    | Notable fields                                                                                                                                                                                                |
| -------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `user`, `session`, `account`, `verification` | Better Auth identity, sessions and linking | `role` (`owner`/`admin`/`support`/`customer`)                                                                                                                                                                 |
| `categories`                                 | Catalogue grouping                         | name, slug, `image_key`                                                                                                                                                                                       |
| `products`                                   | Sellable items                             | name, slug, sku, price_cents, stock, low_stock_threshold, status (`draft`/`active`/`archived`), category, `image_key` (legacy `image_url` fallback)                                                           |
| `customers`                                  | Commercial counterparty                    | name, email, phone, segment (`retailer`/`distributor`/`wholesaler`), notes, `anonymised_at`                                                                                                                   |
| `addresses`                                  | Buyer saved addresses                      | line1/line2, city, region, postal code, country                                                                                                                                                               |
| `discounts`                                  | Promotion rules                            | code, type (`percent`/`fixed`/`free_shipping`), value, min_spend_cents, usage_limit, used_count, per_customer_limit, first_order_only, scope (`all`/`products`/`categories`), window, enabled                 |
| `orders`                                     | Placed orders                              | order_no, customer, channel (`online_store`/`marketplace`/`instagram`/`manual`), status, payment_status, provider (`stripe`/`paypal`/`cod`/`manual`), subtotal/shipping/discount/total cents, idempotency key |
| `order_items`                                | Order lines                                | product reference, qty, unit price                                                                                                                                                                            |
| `order_events`                               | Fulfilment timeline                        | order, status change, actor, timestamp                                                                                                                                                                        |
| `transactions`                               | Money movement                             | order, provider, amount, status, reference                                                                                                                                                                    |
| `invoices`                                   | Billing documents                          | order, number, status (`open`/`paid`/`void`/`refunded`), totals, tax                                                                                                                                          |
| `daily_metrics`                              | Pre-aggregated store metrics               | date, visitors, page views, orders, revenue                                                                                                                                                                   |
| `wishlist_items`                             | Buyer saved products                       | customer, product                                                                                                                                                                                             |
| `reviews`                                    | Product reviews                            | product, customer, rating, title, body, verified                                                                                                                                                              |
| `content_pages`                              | CMS pages and posts                        | slug, kind (`page`/`post`), status (`draft`/`published`), body                                                                                                                                                |
| `store_settings`                             | Store profile and preferences              | name, email, phone, domain, custom domain, notification toggles, tax rates                                                                                                                                    |
| `audit_log`                                  | Who changed what                           | actor, action, target, metadata, timestamp                                                                                                                                                                    |
| `ai_messages`                                | Assistant transcripts                      | role, content, feature, timestamp                                                                                                                                                                             |

### 6.3 Validation and integrity

| ID   | Requirement                                                                                                                 |
| ---- | --------------------------------------------------------------------------------------------------------------------------- |
| DR-1 | All monetary values shall be integers in minor units; no float arithmetic on money.                                         |
| DR-2 | Order totals shall satisfy `total = subtotal + shipping − discount` for every stored order.                                 |
| DR-3 | Discount codes and content slugs shall be unique.                                                                           |
| DR-4 | Order status shall always be a member of `ORDER_STATUSES`, and every change shall be reachable through `ORDER_TRANSITIONS`. |
| DR-5 | Deletion of a product referenced by orders shall be prevented; archiving is the supported path.                             |
| DR-6 | Customer anonymisation shall preserve order and financial aggregates while removing identifiers.                            |
| DR-7 | Refunds shall never exceed the order total.                                                                                 |
| DR-8 | Schema validation shall occur on both client and server from the same `shared` definition.                                  |

### 6.4 Personal data

| Data               | Where                                      | Control                                                            |
| ------------------ | ------------------------------------------ | ------------------------------------------------------------------ |
| Name, email, phone | `user`, `customers`, `orders`, `addresses` | Editable; erasable through anonymise                               |
| Address            | `addresses`, `orders` snapshot             | Editable; erasure via anonymise                                    |
| Session cookie     | Browser                                    | HTTP-only, 8 h expiry                                              |
| Diagnostics blob   | Clipboard (transient)                      | Contains user agent and viewport only; no identifiers beyond those |

Retention: transactional records (orders, invoices, transactions, audit) are retained for financial
traceability; customer identifiers are erasable on request (§FR-9.3).

### 6.5 Client-side persistence

| Key                            | Contents                                                      | Scope                   |
| ------------------------------ | ------------------------------------------------------------- | ----------------------- |
| `opencart.store.bag.v1`        | Bag lines (`productId`, `qty`)                                | Storefront, per browser |
| `opencart.store.wishlist.v1`   | Guest wishlist product ids                                    | Storefront, per browser |
| `opencart-theme`               | `light` or `dark`                                             | Whole app               |
| `opencart.ui`                  | Sidebar collapse, mobile drawer, widget layout, removed cards | Dashboard               |
| `opencart-admin-notifications` | Read, dismissed and cleared notifications                     | Dashboard               |

No personal data shall be written to these keys beyond product ids and UI preferences.

---

## 7. Roles and permissions

| Capability                                                  | Support | Admin | Owner | Buyer      | Guest                 |
| ----------------------------------------------------------- | ------- | ----- | ----- | ---------- | --------------------- |
| Enter `/admin`                                              | Yes     | Yes   | Yes   | No (→ `/`) | No (→ `/login`)       |
| Overview, orders, customers, help                           | Full    | Full  | Full  | —          | —                     |
| Products, content, discounts, finances, analytics, settings | No      | Full  | Full  | —          | —                     |
| Team roles, danger zone                                     | No      | No    | Full  | —          | —                     |
| Storefront, bag, checkout                                   | Yes     | Yes   | Yes   | Yes        | Yes                   |
| Account, addresses, wishlist, reviews                       | —       | —     | —     | Yes        | Wishlist only (local) |
| AI assistant                                                | No      | Yes   | Yes   | —          | —                     |

Enforcement: navigation filters by minimum role (`constants/nav.ts` + `role-gate.tsx`), routes
declare the same minimum, and the API re-checks with its own role middleware. Any capability that
exists only in the UI is a defect.

---

## 8. Order lifecycle

```mermaid
stateDiagram-v2
  [*] --> pending_payment: order placed
  pending_payment --> paid: payment confirmed
  pending_payment --> cancelled: abandoned
  paid --> shipped: fulfilment
  paid --> cancelled: cancelled before shipping
  paid --> refunded: full refund
  shipped --> delivered: carrier confirmation
  shipped --> refunded: full refund
  delivered --> refunded: full refund
  cancelled --> [*]
  refunded --> [*]
```

Rules: transitions outside the diagram are rejected (`409`); a partial refund moves the payment
status to `partially_refunded` while the order keeps its fulfilment status; every transition appends
an `order_events` row; refunds and status changes append an `audit_log` row.

---

## 9. Verification and acceptance

### 9.1 Test layers

| Layer                          | Tool                                    | Where                                | Covers                                                                                                                                     |
| ------------------------------ | --------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Contract and domain unit tests | Vitest                                  | `shared/src/*.test.ts`               | money formatting, schemas, order transitions, storefront contracts                                                                         |
| API unit tests                 | Vitest                                  | `backend/src/**/*.test.ts`           | order-number generation, SQL helpers                                                                                                       |
| API integration tests          | Vitest + Fastify + Postgres (port 5433) | `backend/test/integration/*.test.ts` | access control, account, addresses, checkout, content, customers, discounts, order detail, orders, products, reviews, settings, validation |
| Frontend unit tests            | Vitest + jsdom + MSW                    | `frontend/src/**/*.test.{ts,tsx}`    | bag store, wishlist hook, API client, toast, media, shipping, formatting utilities                                                         |
| Type checking                  | `tsc --noEmit`                          | all workspaces                       | contract drift between apps                                                                                                                |
| Format                         | Prettier                                | repository                           | style and import/tailwind ordering                                                                                                         |

Commands: `bun run typecheck`, `bun test`, `bun run test:integration` (after
`bun run db:test:up`), `bun run lint`, `bun run build`.

### 9.2 Acceptance criteria for the release

1. Storefront: a guest can browse, add to bag, apply a coupon, check out with UPI or COD, and see a
   confirmation with the correct totals.
2. Buyer: can sign up, manage addresses, leave a review, and is redirected away from `/admin`.
3. Seller: can sign in to `/admin`, see the overview for a window, ship a paid order, refund it with
   a reason, and see both events in the timeline and audit log.
4. Catalogue: creating a product makes it purchasable when active, archiving removes it from the
   storefront while preserving history.
5. Access: a support session cannot reach products, finances or settings by URL; the page redirects.
6. Quality gates: typecheck, unit tests, integration tests, lint and build all pass.
7. Deployment: `docker compose up` serves the SPA and API from one origin with migrations applied.

### 9.3 Traceability

| Requirement group | UI                                                                            | API                                                                        | Tests                                                                                                                                |
| ----------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| FR-1              | `pages/home-page.tsx`, `shop-page.tsx`, `product-page.tsx`, `page-view.tsx`   | `/api/store/*`                                                             | `shared/src/storefront.test.ts`, `backend/test/integration/checkout.test.ts`                                                         |
| FR-2              | `stores/cart-store.tsx`, `hooks/use-wishlist.ts`                              | `/api/account/wishlist*`                                                   | `frontend/src/stores/cart-store.test.tsx`, `frontend/src/hooks/use-wishlist.test.tsx`, `frontend/src/utils/wishlist-storage.test.ts` |
| FR-3              | `pages/checkout-page.tsx`, `confirmation-page.tsx`                            | `/api/store/orders*`, `/api/store/coupons/validate`                        | `backend/test/integration/checkout.test.ts`, `backend/test/integration/validation.test.ts`, `frontend/src/utils/shipping.test.ts`    |
| FR-4              | `pages/login-page.tsx`, `account-page.tsx`                                    | `/api/auth/*`, `/api/account*`                                             | `backend/test/integration/access.test.ts`, `account.test.ts`, `addresses.test.ts`                                                    |
| FR-5              | `admin/components/layout/*`, `admin/constants/nav.ts`                         | —                                                                          | `backend/test/integration/access.test.ts`                                                                                            |
| FR-6              | `admin/pages/dashboard-page.tsx`                                              | `/api/dashboard/summary`                                                   | manual demonstration                                                                                                                 |
| FR-7              | `admin/pages/orders-page.tsx`, `order-detail-page.tsx`                        | `/api/orders*`                                                             | `backend/test/integration/orders.test.ts`, `order-detail.test.ts`, `shared/src/domain.test.ts`                                       |
| FR-8              | `admin/pages/products-page.tsx`                                               | `/api/products*`, `/api/categories`                                        | `backend/test/integration/products.test.ts`, `shared/src/schemas.test.ts`                                                            |
| FR-9              | `admin/pages/customers-page.tsx`, `customer-detail-page.tsx`                  | `/api/customers*`                                                          | `backend/test/integration/customers.test.ts`                                                                                         |
| FR-10             | `admin/pages/discounts-page.tsx`                                              | `/api/discounts*`                                                          | `backend/test/integration/discounts.test.ts`                                                                                         |
| FR-11             | `admin/pages/{invoices,invoice,transactions,reports}-page.tsx`                | `/api/invoices*`, `/api/transactions`, `/api/reports/*`, `/api/finances/*` | `backend/test/integration/settings.test.ts`, integration suite                                                                       |
| FR-12             | `admin/pages/analytics-page.tsx`                                              | `/api/analytics/*`                                                         | manual demonstration                                                                                                                 |
| FR-13             | `admin/pages/content-page.tsx`                                                | `/api/content*`                                                            | `backend/test/integration/content.test.ts`                                                                                           |
| FR-14             | `admin/pages/settings-page.tsx`                                               | `/api/settings*`, `/api/team*`, `/api/audit`                               | `backend/test/integration/settings.test.ts`, `access.test.ts`                                                                        |
| FR-15             | `admin/pages/assistant-page.tsx`                                              | `/api/ai/*`                                                                | inspection (needs a live key)                                                                                                        |
| FR-16             | `admin/pages/help-page.tsx`                                                   | `/api/health`                                                              | manual demonstration                                                                                                                 |
| FR-17             | `admin/components/layout/notifications-popover.tsx`                           | — (client state)                                                           | manual demonstration                                                                                                                 |
| FR-18             | `frontend/src/services/api-client.ts`                                         | all                                                                        | `frontend/src/admin/services/api-client.test.ts`, `backend/test/integration/validation.test.ts`                                      |
| FR-19             | `admin/features/products/components/product-form-sheet.tsx`, image components | `/api/products/:id/image`, `/api/media/files/*`                            | `backend/src/services/media.service.test.ts`, `backend/src/lib/image.test.ts`, `backend/test/integration/media.test.ts`              |

---

## 10. Known limitations and deferred requirements

| ID   | Item                                | Current state                                                                                                              | Why deferred                                         |
| ---- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| DE-1 | Real payment acquisition            | UPI, card and COD are simulated; no PSP is contacted                                                                       | Out of scope for 1.0                                 |
| DE-2 | Transactional email                 | No sign-up, order or refund email is sent                                                                                  | Requires an email provider                           |
| DE-3 | JavaScript bundle split             | One ~1.28 MB app chunk triggers the size warning                                                                           | Route-level `import()` for charts and heavy features |
| DE-4 | Server-side notifications           | The feed is seeded client-side and stored per browser                                                                      | Needs an events pipeline                             |
| DE-5 | Rate limiting and hardening headers | Absent (only CORS, cookie and `nosniff` are in place)                                                                      | Needs an operational decision on limits              |
| DE-6 | Reduced-motion coverage             | New motion respects the preference; sheets, drawers and several CSS keyframes do not (HIGH row in `docs/motion-review.md`) | Tracked with a fix list                              |
| DE-7 | Localisation and multi-currency     | INR only; `money.ts` supports a currency parameter but no locale switch is exposed                                         | Product decision                                     |
| DE-8 | Multi-store tenancy                 | One store per deployment                                                                                                   | Architecture change                                  |
| DE-9 | Audit log UI filtering              | Activity log lists entries; no filter or export                                                                            | Follow-up                                            |

---

## 11. Requirement index

| Group                                                           | Count   | Priority mix               |
| --------------------------------------------------------------- | ------- | -------------------------- |
| FR-1 … FR-5 (storefront, checkout, accounts, shell)             | 34      | Mostly Must                |
| FR-6 … FR-10 (overview, orders, products, customers, discounts) | 27      | Must/Should                |
| FR-11 … FR-14 (finances, analytics, content, settings)          | 23      | Must/Should                |
| FR-15 … FR-18 (AI, help, notifications, API)                    | 20      | Should/Could               |
| FR-19 (image storage and delivery)                              | 8       | Must                       |
| **Functional total**                                            | **112** |                            |
| NFR-1 … NFR-8                                                   | 42      | Must with measured targets |
| DR-1 … DR-8                                                     | 8       | Must                       |

Every _Must_ requirement is either covered by an automated test or by an acceptance criterion in
§9.2. Deferred items in §10 are not Musts and must not be treated as regressions.
