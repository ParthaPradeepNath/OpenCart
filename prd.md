# OpenCart — Product Requirements Document (PRD)

| Field | Value |
|---|---|
| Product | OpenCart — E-Commerce Microservices Platform |
| Version | 1.0 (draft) |
| Owner | Product / Engineering |
| Status | Draft for review |

---

## 1. Overview

OpenCart is a full-stack e-commerce platform built as a set of small services. Each business area (catalog, cart, orders, payments, users) runs in its own service. A React storefront and a React admin panel talk to the services through one API gateway.

The stack is TypeScript on both sides, Node.js on the server, Docker for packaging, and Postgres for data. Neon hosts the managed Postgres.

## 2. Problem

Small and medium shops need a store that is:

- easy to scale under traffic spikes (sales, campaigns),
- easy to change one part without a full redeploy,
- cheap to run in development and in production.

A single large application makes these goals slow and risky. Small services with clear owner teams make them cheaper.

## 3. Goals and Non-Goals

### Goals

1. A shopper can browse, search, add to cart, pay and track an order.
2. An admin can manage products, stock, orders and users.
3. Each service has its own database schema and deploys on its own.
4. The full system runs locally with one command (`docker compose up`).
5. The system serves 1,000 concurrent users with under 300 ms p95 on read paths.

### Non-Goals (v1)

- Multi-vendor marketplace.
- Mobile native apps.
- Multi-currency and multi-language.
- Subscriptions and recurring billing.
- Machine learning recommendations.

## 4. Users

| Persona | Needs |
|---|---|
| Shopper (guest or registered) | Find products fast, trust the checkout, track orders. |
| Shop admin | Change catalog and stock, handle orders and refunds. |
| Support agent | Look up a customer and an order, read status history. |
| Developer / operator | Run, test, deploy and watch the system. |

## 5. Scope — Services

```
                 ┌─────────────────────┐
   React Store ──┤                     │
                 │    API Gateway      ├── Auth Service
   React Admin ──┤  (routing, auth)    ├── Catalog Service
                 └─────────────────────┘── Cart Service
                                          ── Order Service
                                          ── Payment Service
                                          ── Notification Service (email)
```

| Service | Owns | Key endpoints (v1) |
|---|---|---|
| API Gateway | Routing, rate limit, token check | `/api/*` proxy |
| Auth | Users, sessions, roles (Better Auth) | Better Auth routes under `/api/auth/*`, plus `GET /auth/me` |
| Catalog | Products, categories, stock | `GET /products`, `GET /products/:id`, `POST /products` (admin) |
| Cart | Carts, cart lines | `GET /cart`, `POST /cart/items`, `PATCH /cart/items/:id`, `DELETE /cart/items/:id` |
| Order | Orders, order lines, status | `POST /orders`, `GET /orders`, `GET /orders/:id`, `PATCH /orders/:id/status` |
| Payment | Payment intent, webhook | `POST /payments/intent`, `POST /payments/webhook` |
| Notification | Email events | internal only (event consumer) |

### Service rules

- Each service has its own Postgres schema. No service reads another service's tables.
- Services talk with HTTP (sync) and an event bus (async). Start with a simple event table plus a worker; move to a broker later.
- All services are stateless. Sessions live in the token.

## 6. Key User Flows

### 6.1 Browse and add to cart

1. Shopper opens the storefront. The storefront asks Catalog for a product list.
2. Shopper filters by category and price. Catalog returns pages of products.
3. Shopper opens a product. The storefront shows details and stock.
4. Shopper clicks "Add to cart". Cart stores the line for guest or user.

### 6.2 Checkout

1. Shopper opens the cart. Cart shows lines, totals and stock checks.
2. Shopper enters shipping data and clicks "Pay".
3. Cart calls Order. Order creates an order in `pending_payment`, with a stock hold.
4. Order calls Payment to create a payment intent.
5. Payment confirms by webhook. Payment emits `payment.succeeded`.
6. Order moves to `paid`, reduces stock in Catalog, emits `order.paid`.
7. Notification sends a receipt email. Cart is cleared.

### 6.3 Admin order handling

1. Admin opens the order list. Filters by status and date.
2. Admin opens an order. Sees lines, payment state and event history.
3. Admin sets status to `shipped` or `refunded`. Order records who and when.

## 7. Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-1 | Register and log in with email and password. Better Auth stores and hashes the password. | Must |
| FR-2 | Role-based access: `customer`, `admin`, `support`. | Must |
| FR-3 | Product list with filter, sort and page. | Must |
| FR-4 | Product detail page with stock state. | Must |
| FR-5 | Cart works for guests (cookie key) and for logged-in users. | Must |
| FR-6 | Stock hold at order creation. Release on timeout (15 min). | Must |
| FR-7 | Card payment through one provider (e.g. Stripe). Webhook is the source of truth. | Must |
| FR-8 | Order status machine: `pending_payment → paid → shipped → delivered`, plus `cancelled` and `refunded`. | Must |
| FR-9 | Admin CRUD for products and categories. | Must |
| FR-10 | Receipt email on `order.paid`. | Should |
| FR-11 | Product search by name (Postgres full-text). | Should |
| FR-12 | Idempotency keys on order and payment creation. | Must |
| FR-13 | Health endpoint and metrics on every service. | Must |
| FR-14 | Order event history shown in admin. | Should |
| FR-15 | Discount codes. | Could |

## 8. Non-Functional Requirements

| Area | Target |
|---|---|
| Performance | Read p95 < 300 ms, write p95 < 800 ms at 1,000 concurrent users. |
| Availability | 99.9% per month for the gateway and checkout path. |
| Consistency | Order and payment state must not diverge. Use idempotency and events. |
| Security | TLS everywhere. Better Auth session cookie, plus a short JWT (15 min) for service calls. Rate limit on auth. OWASP Top 10 checks. |
| Privacy | Collect only data needed to ship and bill. Support data export and delete. |
| Observability | Structured JSON logs with a request id. One trace per checkout. |
| Accessibility | Storefront meets WCAG 2.1 AA. Keyboard checkout works. |
| Browsers | Last 2 versions of Chrome, Firefox, Safari, Edge. Mobile web first. |

## 9. Technical Design

### 9.1 Stack

| Layer | Choice |
|---|---|
| Language | TypeScript (strict mode) everywhere |
| Frontend | React 18 + Vite, React Router, TanStack Query, Tailwind CSS |
| Backend | Node.js 22, Fastify (or Express), Zod for input checks |
| Auth | Better Auth (self-hosted) with the JWT plugin, a Postgres adapter and the twoFactor and organization plugins |
| Data | Postgres 16 (Docker locally), Neon (hosted), Prisma or Drizzle for access |
| Packaging | Docker multi-stage builds, Docker Compose for local |
| Tests | Vitest (unit), Supertest (API), Playwright (checkout path) |
| CI | GitHub Actions: typecheck, lint, test, build image |

### 9.2 Repository layout (monorepo)

```
opencart/
  apps/
    storefront/        # React shopper app
    admin/             # React admin app
  services/
    gateway/
    auth/
    catalog/
    cart/
    order/
    payment/
    notification/
  packages/
    shared/            # types, zod schemas, event contracts
    ui/                # shared React components
    config/            # eslint, tsconfig, env loader
  infra/
    docker-compose.yml
    db/                # migrations per service
  prd.md
```

Use a workspace tool (pnpm workspaces or Turborepo) to share `packages/*`.

### 9.3 Data model (v1, per service schema)

- **auth**: tables owned by Better Auth — `user`, `session`, `account`, `verification`. Add `role` and `store_id` to `user` as extra fields. Team and 2FA plugins add their own tables.
- **catalog**: `products(id, name, slug, description, price_cents, currency, category_id, stock, status)`, `categories(id, name, slug, parent_id)`.
- **cart**: `carts(id, owner_key, user_id, updated_at)`, `cart_items(id, cart_id, product_id, qty, unit_price_cents)`.
- **order**: `orders(id, user_id, status, total_cents, shipping_json, created_at)`, `order_items(...)`, `outbox(event_type, payload, sent_at)`.
- **payment**: `payments(id, order_id, provider_ref, amount_cents, status)`.

Money is stored in integer cents. No floats.

### 9.4 Events (v1 contract, in `packages/shared`)

| Event | Producer | Consumers |
|---|---|---|
| `order.created` | Order | Payment, Notification |
| `order.paid` | Order | Notification, Catalog (stock commit) |
| `payment.succeeded` | Payment | Order |
| `payment.failed` | Payment | Order, Notification |
| `stock.released` | Order | Catalog |

Delivery is at-least-once. Consumers must be idempotent.

### 9.5 Environments

| Env | Postgres | Deploy |
|---|---|---|
| Local | Docker `postgres:16` | `docker compose up` |
| Preview | Neon branch per pull request | Container host |
| Staging | Neon (separate project) | Same as production |
| Production | Neon (Primary + read replica) | Container host (Fly.io, Railway or AWS ECS) |

Neon branching gives each PR a clean database. Use the pooled connection string for app traffic and the direct string for migrations.

### 9.6 Authentication (Better Auth)

We use Better Auth, not hand-written JWT code and not a hosted service. It is a TypeScript library that runs inside `services/auth`.

**Why**

- It is self-hosted. No per-user fee and no vendor lock. User data stays in our Neon Postgres.
- Sessions live in the database, so logout and revoke work at once.
- The `jwt` plugin gives a JWKS endpoint. The gateway and every service check the token with the public key. No call to the auth service on each request.
- Plugins cover the features we already planned: `organization` (teams), `admin` (roles), `twoFactor` (2FA in admin panel §6.10).
- It handles email and password, hashing, session refresh and email checks.

**Setup**

| Item | Value |
|---|---|
| Where it runs | `services/auth`, on our own Fastify server |
| Adapter | Postgres (Drizzle) via the Neon connection string |
| Env vars | `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `DATABASE_URL` (auth schema only) |
| Enable | `emailAndPassword`, `jwt`, `organization`, `admin`, `twoFactor` |
| Token for services | `GET /api/auth/token` (15 min). Services verify with `GET /api/auth/jwks` |
| Cookie | httpOnly, `SameSite=Lax`, `Secure` on HTTPS. Shared only in the storefront and admin domains |
| Roles | `customer`, `admin`, `support` in `user.role`. Better Auth `admin` plugin holds the checks |

**Rules**

1. The browser never gets the `BETTER_AUTH_SECRET` or the `GEMINI_API_KEY` (see admin panel §6.12).
2. A service trusts only a token that passes the JWKS check. It reads the role from the token claims. It never asks the auth database.
3. The gateway does a token check once per request, then passes `user.id` and `role` in headers to the inner service.
4. Guest carts use a signed cookie key, not a user. The guest can log in later and the cart merges.
5. Keep the auth package at one version across the repo (Better Auth and its `@better-auth/*` packages move together).
6. Run Better Auth migrations as part of the auth service deploy, not by hand.

**Out of scope for v1:** social login, SSO, SAML, SCIM, magic links.

## 10. Milestones

| Milestone | Content | Exit criteria |
|---|---|---|
| M0 — Setup | Monorepo, Docker Compose, Postgres, CI | `docker compose up` runs gateway + one service; CI is green |
| M1 — Catalog + Auth | Product list and detail, Better Auth login, roles | A shopper can log in and browse; a service accepts the token |
| M2 — Cart | Guest and user carts, stock checks | Cart persists across pages |
| M3 — Checkout | Order, Payment (test mode), stock hold | A full test payment creates a paid order |
| M4 — Admin | Product CRUD, order list and status | Admin ships a test order |
| M5 — Hardening | Idempotency, observability, rate limits, a11y pass | NFR targets met in a load test |
| M6 — Launch | Production env, Neon production, backup and restore test | First real order |

## 11. Success Metrics

- Checkout completion rate ≥ 60% of carts with a payment start.
- p95 read latency < 300 ms; p95 checkout < 800 ms.
- Error rate < 0.5% of requests.
- Order/payment state mismatch = 0 per week.
- Deploy one service without touching the others (proven in M5).

## 12. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Distributed state mismatch (order vs payment) | High | Outbox pattern, idempotency keys, webhook as truth, reconciliation job |
| Microservices slow down v1 delivery | Medium | Start with 3 services (gateway+catalog+order); split later |
| Neon connection limits | Medium | Pooled connections, small pool per service |
| Name clash with existing "OpenCart" product | Medium | Legal check before public release |
| Payment provider test coverage gaps | High | Use provider test cards and webhook replay in staging |

## 13. Open Questions

1. Which payment provider is approved for the target market?
2. Do we need guest checkout in v1, or is an account required?
3. Where do product images live (S3-compatible store, CDN)?
4. What is the target region for Neon (latency)?
5. Who owns support tooling — build now or use the admin panel?

## 14. Out of Scope for This Document

API wire details, screen designs, migration files and infrastructure code. These get their own specs after this PRD is approved.
