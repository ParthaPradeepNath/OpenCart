# OpenCart — Storefront PRD

| Field | Value |
|---|---|
| Product | OpenCart buyer storefront (`frontend/`) |
| Version | 1.0 (draft) |
| Status | Draft for review |
| Scope | Buyer-facing app, its public API (`/api/store/*`, `/api/account`), and copy/content |
| Out of scope | `admin/` — the seller dashboard is complete and is not changed by this document |

---

## 1. Overview

The storefront is what a buyer sees before they have any reason to trust us: the landing page, the
catalogue, the product page, the bag and the checkout. The admin already produces everything the
store needs to sell — products, categories, discounts, orders, content pages. This document plans
the buyer side so it reads as one deliberate shop rather than a demo of a catalogue.

The bet: a small, opinionated catalogue sold through a short, confident path. Landing page earns
attention, department or search narrows it, product page answers the last doubts, checkout gets out
of the way.

---

## 2. Where the storefront stands today

Audited from `frontend/src`, `backend/src/routes/store.ts`, `backend/src/routes/account.ts` and
`backend/src/db/schema.ts`.

### 2.1 Already built

| Area | State | Notes |
|---|---|---|
| Landing page | Built | Hero, trust marquee, six department tiles, trending grid, brand story, new arrivals, newsletter |
| Catalogue | Built | `/shop` with department chip filter, text search, four sorts, 60-item cap |
| Product page | Built | Gallery placeholder art, price/compare-at, stock, quantity, related items |
| Bag | Built | Local-storage cart, slide-over drawer, free-shipping progress, quantity controls |
| Checkout | Built (guest) | Single-page form, server-validated, discount code, stock reservation, real order rows |
| Confirmation | Built | `/order/:orderNo` with items, totals, address |
| Auth | Built | Shared `/login` and `/signup` for Seller and Buyer, seller lands on `/admin` |
| Header/account | Built | Session-aware, seller gets a dashboard link, buyer gets a placeholder menu |
| Design system | Built | Paper/ink palette, `display` type, grain, `motion` transitions, keyline icons |

### 2.2 Gaps that block a real launch

| # | Gap | Impact |
|---|---|---|
| G1 | No payment step. Every storefront order is written as `pending_payment` and only an admin changes it. | Checkout completes but nothing is ever paid. |
| G2 | `/api/account` exists and returns orders/spend for the signed-in buyer, but no screen consumes it. | Buyer accounts are dead ends. |
| G3 | Order lookup is public and sequential (`#10001`, `#10002`). | Anyone can enumerate other people's orders and addresses. |
| G4 | Cart lives only in this browser; no merge on sign-in, no cart page. | Signed-in buyers lose their bag across devices. |
| G5 | Discount codes are validated only at submit. | Buyer learns the code is dead after filling the form. |
| G6 | No product images rendered (`products.imageUrl` exists, frontend draws `ProductArt`). | Cannot show a real catalogue. |
| G7 | No wishlist, reviews, returns, tracking or saved addresses. | No reason to come back after one order. |
| G8 | `content_pages` is managed in admin but never read by the storefront. | Shipping/returns/privacy pages cannot ship. |
| G9 | No 404 route — unknown URLs render the homepage. | Broken links look like a bug, not a miss. |
| G10 | No SEO surface: single `index.html` title, no per-page meta, no sitemap, no prerender. | Product pages are invisible to search and social. |
| G11 | Catalogue filters are department + text only; no price, rating or availability facets; no pagination. | Unusable past ~60 SKUs. |
| G12 | Newsletter form is a `preventDefault` no-op. | Captured emails are discarded. |
| G13 | No email on order placed/paid/shipped. | Buyer has no receipt. |
| G14 | No analytics events. | Cannot measure the funnel we are planning. |

---

## 3. Goals and Non-Goals

### Goals

1. A first-time buyer understands what the shop sells within five seconds and can reach a product
   in two clicks.
2. A buyer completes a purchase — including payment — without leaving the storefront or creating an
   account.
3. A registered buyer can see every order, track the active one, and re-order or return from their
   account.
4. Every page that mentions a policy (shipping, returns, warranty) is driven by admin content, not
   hard-coded copy.
5. The storefront holds 90+ Lighthouse performance and WCAG 2.1 AA on the four funnel pages (`/`,
   `/shop`, `/product/:slug`, `/checkout`).

### Non-Goals (v1)

- Native apps, PWA install, offline mode.
- Multi-currency, multi-language, regional pricing.
- Marketplace / multi-vendor sellers.
- Subscriptions, pre-orders, back-in-stock waitlists.
- Live chat, AR, ML recommendations.
- Storefront dark mode (admin has it; the shop is intentionally one look).

---

## 4. Users

| Persona | Context | What they need |
|---|---|---|
| Guest buyer | Arrives from social or search, on a phone, no account | Fast product page, honest stock and delivery, guest checkout, order number by email |
| Registered buyer | Repeat customer | Saved addresses, order history, tracking, easy returns, wishlist |
| Gift buyer | Buys for someone else | Gift note at checkout, no prices on the packing slip, delivery date visible |
| Returning visitor | Comparing two products | Recently viewed, wishlist, clear compare-at price |
| Support agent | Handles a "where is my order" email | Guest order lookup by order number + email |
| Seller (indirect) | Uses admin | Orders from the storefront appear with correct channel, discount and stock movement |

---

## 5. Catalogue and service taxonomy

### 5.1 Departments

The seed already defines six departments and `categories.parent_id` already supports one level of
nesting. Keep six top-level departments in v1 — enough to feel curated, small enough that none looks
empty:

| Department | Slug | Sub-collections (level 2, optional) |
|---|---|---|
| Audio | `audio` | Headphones, Speakers, Microphones |
| Wearables | `wearables` | Watches, Bands |
| Phones & Tablets | `phones-tablets` | Phones, Tablets, Cases |
| Computing | `computing` | Laptops, Desktops, Displays, Keyboards |
| Gaming | `gaming` | Consoles, Controllers, Headsets |
| Home & Living | `home-living` | Lighting, Furniture, Kitchen |

Rules:

- A department appears on the landing page only when it has at least one active product.
- Sub-collections ship when the catalogue passes roughly 60 active SKUs; the schema is ready now, the
  UI can stay flat until then.
- Do not add a new top-level department without at least 6 active products in it.
- Department copy (one-line description, hero tone) lives in a small frontend map keyed by slug, not
  in the database, so a typo does not empty a page.

### 5.2 Product facets

Derived from existing columns, no schema change needed for v1:

| Facet | Source | Behaviour |
|---|---|---|
| Department | `categories.slug` | Chips + URL |
| Price band | `price_cents` | Under ₹1,000 / ₹1,000–5,000 / ₹5,000–15,000 / Above |
| Availability | `stock` | In stock only |
| Rating | `rating` | 4★ and up |
| On sale | `compare_at_cents > price_cents` | "Sale" toggle |
| Tag collection | `tags[]` | Renders as a "Collections" row (e.g. `audio`, `vip`) |

Brand is not modelled. If buyers need brand filtering, add `products.brand` (text, nullable) as an
additive migration and surface it in admin Products; until then, tags carry it.

### 5.3 Buyer services

| Service | Priority | v1 behaviour |
|---|---|---|
| Browse + search + filter | P0 | `/shop`, URL-driven state, shareable links |
| Product detail | P0 | Gallery, variants (later), stock, delivery estimate, reviews summary |
| Bag | P0 | Drawer + full `/cart` page, persisted, merges on sign-in |
| Guest checkout | P0 | Three steps, one page, no account required |
| Payments | P0 | Provider redirect/UPI + Cash on Delivery |
| Order confirmation + email | P0 | `/order/:orderNo` plus receipt email |
| Order tracking | P0 | `/track` for guests, `/account/orders/:orderNo` for signed-in |
| Accounts | P1 | Sign up/in, profile, addresses, order history |
| Wishlist | P1 | Local for guests, server-synced once signed in |
| Reviews | P1 | Read on PDP; write after delivery; admin-moderated |
| Returns | P1 | Request from account or `/track`, 30-day window, admin approves |
| Discount codes | P0 | Validate in bag, apply at checkout |
| Content pages | P1 | `/pages/:slug` from `content_pages` |
| Newsletter | P1 | Real capture endpoint |
| Contact / help | P2 | Form + FAQ driven by content pages |
| Recently viewed | P2 | Local, shown on PDP and empty bag |

---

## 6. Information architecture

| Route | Screen | Auth | Notes |
|---|---|---|---|
| `/` | Landing | Public | |
| `/shop` | All products | Public | `?q`, `?category`, `?sort`, `?price`, `?rating`, `?sale`, `?page` |
| `/shop/:category` | Department landing | Public | Same grid, editorial header per department |
| `/shop/:category/:sub` | Sub-collection | Public | Only after level-2 exists |
| `/product/:slug` | Product detail | Public | |
| `/cart` | Bag (full page) | Public | Drawer links here |
| `/checkout` | Checkout | Public (guest) | Steps: details → delivery → payment |
| `/order/:orderNo` | Confirmation | Public + token | Reveals address only with matching email or session |
| `/track` | Guest order lookup | Public | Order number + email |
| `/account` | Overview | Buyer | Totals, active order, shortcuts |
| `/account/orders` | Order history | Buyer | |
| `/account/orders/:orderNo` | Order detail + tracking | Buyer | |
| `/account/addresses` | Address book | Buyer | |
| `/account/wishlist` | Wishlist | Buyer | |
| `/account/returns` | Returns | Buyer | |
| `/account/profile` | Profile + password | Buyer | |
| `/login`, `/signup` | Auth | Public | Shared with seller, unchanged pattern |
| `/forgot-password`, `/reset-password` | Recovery | Public | |
| `/pages/:slug` | Content page | Public | Shipping, returns, warranty, privacy, terms, about |
| `/contact` | Contact | Public | Posts to API, shows content-page FAQ |
| `*` | 404 | Public | Search box + top departments |

Guardrails:

- `/account/*` redirects to `/login?next=<path>` and returns there after sign-in.
- Seller accounts hitting `/account/*` are redirected to `/admin` — the admin already owns that role.
- `/checkout` with an empty bag redirects to `/shop` with a toast, never renders an empty form.

---

## 7. Landing page

The landing page is the shop's shop window. Current sections stay, three get reworked and four are
added.

| # | Section | Content | Data |
|---|---|---|---|
| 1 | Announcement bar | Free shipping threshold, returns window, currency | Static |
| 2 | Header | Logo, `Shop all`, department mega-menu, search with suggestions, account, bag | Catalogue categories |
| 3 | Hero | One editorial headline, one paragraph, two CTAs, one hero product card, two floating proof chips | First featured product |
| 4 | Trust marquee | Shipping, returns, dispatch, secure payment, GST | Static |
| 5 | Departments | Six tiles, icon, name, live product count | `categories[]` |
| 6 | Trending now | Eight products, rating-led | `products` sorted by rating |
| 7 | **The edit (new)** | Half-and-half editorial banner: one collection story, one product trio, one CTA to that department | One chosen department |
| 8 | **Best sellers (new)** | Four products by units sold, with a "Bought 320 times this month" line | Needs a `best-selling` sort (see §11) |
| 9 | Brand story | Approach, three perks, review quote, two product stills | Static + one review |
| 10 | New arrivals | Horizontal rail of the next eight products | `products` sorted newest |
| 11 | **Reviews (new)** | Three verified reviews with product thumbnails and a 4.8 average | Reviews API, static fallback |
| 12 | **Recently viewed (new)** | Appears only when the visitor has history | Local storage |
| 13 | Newsletter | Real capture, one email a month, unsubscribe promise | `POST /api/store/newsletter` |
| 14 | **Footer (rework)** | Four columns: Shop, Help (content pages), Company, Contact; payment marks; address; social | Content pages |

Copy rules: sentence case, no superlatives, no manufactured urgency, prices always with GST
included. Every section has a skeleton state and a no-data state; no section renders an empty box.

---

## 8. Screen specifications

### 8.1 Catalogue (`/shop`, `/shop/:category`)

- Editorial header: department name, one line of copy, live product count.
- Filter bar: department chips, search field, sort select, and a **Filters** button opening a drawer
  on mobile / inline row on desktop (price band, rating, in stock, sale).
- Grid: 2 columns mobile, 3 tablet, 4 desktop. Card shows art, department, name, rating, price,
  compare-at, and a stock badge when under 5.
- Pagination: 24 per page with "Load more"; filters and page live in the URL so a link restores the
  exact view.
- Empty state: suggests the two nearest departments and a search field.
- Errors: retry card, never a blank page.

### 8.2 Product detail (`/product/:slug`)

Order of information, top to bottom on mobile:

1. Breadcrumb: Home / Department / Product.
2. Gallery: main image, thumbnails, zoom on desktop. Falls back to `ProductArt` when
   `imageUrl` is null, so the demo catalogue still looks intentional.
3. Title, rating + review count (link to reviews), price with compare-at and saving percent.
4. Stock line: "In stock · ships in 24 hours", "Only 3 left" or "Sold out — notify me later".
5. Quantity stepper, **Add to bag**, **Buy now** (adds and goes to checkout).
6. Delivery estimate from PIN code (client-side ranges in v1).
7. Accordions: Description, Shipping & returns, Warranty.
8. Reviews summary (average, histogram, three reviews, "See all").
9. "Complete the setup" — three related products from the same department.
10. Sticky add-to-bag bar on mobile after the fold.

### 8.3 Bag (`/cart` + drawer)

- Lines with art, name, department, unit price, quantity stepper, remove, line total.
- Stock warnings inline ("Only 2 left, quantity adjusted").
- Discount field that validates immediately (`POST /api/store/coupons/validate`) and shows the
  applied code as a removable chip.
- Order summary: subtotal, discount, shipping, total, free-shipping progress.
- Empty state: "Your bag is empty" + trending grid + recently viewed.
- Sign-in merge: on login, guest lines merge with the server cart, higher quantity wins.

### 8.4 Checkout (`/checkout`)

One page, three numbered steps, linear validation, no modal maze.

| Step | Fields | Behaviour |
|---|---|---|
| 1. Contact | Email, phone, name | Email pre-fills from session; "Sign in for saved addresses" link |
| 2. Delivery | Address, PIN, city, state, address book (signed-in), gift note | PIN drives the delivery estimate |
| 3. Payment | UPI / Card / Netbanking via provider, or Cash on Delivery | Shipping method: Standard free over ₹1,499, Express flat fee |

Rules:

- Server remains the source of truth: prices, stock, discount and totals are re-validated on submit.
- Submit uses an idempotency key so a double tap cannot create two orders.
- On success: navigate to `/order/:orderNo`, clear the bag, fire `purchase`.
- On stock failure: return to the bag with the offending line flagged.
- On payment failure: order stays `pending_payment`, retry button keeps the same order number.
- Card data never touches our code; the provider handles the instrument.

### 8.5 Confirmation and tracking (`/order/:orderNo`, `/track`)

- Confirmation: success mark, order number, delivery estimate, item list, totals, address, "Track
  order" and "Create an account to save this" (for guests).
- Tracking: four-step timeline (Placed → Paid → Shipped → Delivered) driven by order status and
  timestamps, carrier and tracking number when present, plus "Request a return" after delivery.
- Guest `/track` requires order number **and** email, then returns the same payload.
- `/order/:orderNo` shows the address only for the owning session or with a signed token from the
  confirmation email (fixes G3).

### 8.6 Account (`/account/*`)

- Overview: lifetime spend, open orders, last order card, saved addresses count, wishlist count.
- Orders: table with number, date, status chip, total, items count, tracking; detail mirrors §8.5.
- Addresses: cards with default flag, add/edit/delete, one default enforced.
- Wishlist: grid of saved products, move to bag, remove.
- Returns: eligible orders, reason select, notes, status of past requests.
- Profile: name, email, phone, password change, marketing opt-in, sign out everywhere.

### 8.7 Auth

Keep the existing split-screen visual. Additions: `next` redirect, forgot/reset password, inline
validation, "Continue as guest" from signup, and a clear two-door choice (Buyer / Seller) already
present. Buyer sign-up never creates a seller.

### 8.8 Content pages (`/pages/:slug`)

Render `content_pages` where `status = published`: title, excerpt, body (markdown → HTML, sanitised),
updated date, and a help sidebar linking the other published pages. Seed publishes Shipping, Returns,
Warranty, Privacy, Terms, About.

### 8.9 Errors and empty states

404 page with search and departments; 500 boundary with a retry; offline banner for the bag;
toast for every mutation (add, remove, coupon, wishlist, address).

---

## 9. Core user flows

### 9.1 Discovery to bag

```mermaid
flowchart LR
  A[Landing] --> B{Intent}
  B -->|Browse| C[Department]
  B -->|Search| D[Results]
  B -->|Ad deep link| E[Product]
  C --> E
  D --> E
  E -->|Add to bag| F[Bag drawer]
  E -->|Buy now| G[Checkout]
  F --> G
```

### 9.2 Checkout

```mermaid
flowchart LR
  A[Bag] --> B[Contact]
  B --> C[Delivery]
  C --> D[Payment]
  D -->|Paid| E[Confirmation]
  D -->|COD| E
  D -->|Failed| D2[Retry same order]
  D2 --> D
  E --> F[Receipt email]
  F --> G[Track order]
```

Failure branches to design for: item sold out between bag and submit, coupon expired, payment
declined, address invalid, provider timeout (order stays pending, retry resumes), double submit.

### 9.3 Post-purchase

```mermaid
flowchart LR
  A[Confirmation] --> B[Email receipt]
  B --> C[Track]
  C --> D{Delivered?}
  D -->|No| C
  D -->|Yes| E[Review request]
  E --> F[Review / Return]
  F --> G[Wishlist or re-order]
```

### 9.4 Guest to account

Guest orders by email → confirmation offers account creation → sign-up with the same email claims
the guest order history and wishlist → bag and addresses carry over.

---

## 10. Components and design system

Keep the existing palette and type. New shared pieces:

| Component | Used by |
|---|---|
| `DepartmentMenu` (mega menu) | Header |
| `SearchSuggestions` (products + departments, debounced) | Header |
| `FilterDrawer` / `FilterRow` | Catalogue |
| `Pagination` (`Load more`) | Catalogue |
| `Gallery` (with `ProductArt` fallback) | PDP |
| `StockBadge`, `PriceTag` | Cards, PDP, bag |
| `Accordion` | PDP |
| `ReviewSummary`, `ReviewList`, `ReviewForm` | PDP, account |
| `CouponField` | Bag, checkout |
| `AddressCard`, `AddressForm` | Checkout, account |
| `OrderTimeline` | Tracking, account |
| `ReturnForm` | Account, tracking |
| `StepHeader` | Checkout |
| `EmptyState`, `ErrorState`, `Skeleton` | Everywhere |
| `Toast` (already `notch-toast`) | Everywhere |

Rules: no new colour tokens; components read `line`, `surface`, `paper`, `ink`, `muted`, `accent`,
`success`, `danger`. Motion is limited to entrance and drawer transitions, and respects
`prefers-reduced-motion`.

---

## 11. API contract changes

All additive; nothing in `admin/` changes.

| Endpoint | Change | Why |
|---|---|---|
| `GET /api/store/catalog` | Add `minPrice`, `maxPrice`, `minRating`, `inStock`, `onSale`, `page`, `perPage`; add `sort=best-selling` and `sort=newest`; return `facets` with price bounds and counts | G11, best sellers section |
| `GET /api/store/categories/:slug` | New: department header copy, sub-collections, product count | §8.1 |
| `GET /api/store/products/:slug` | Add `images[]`, `reviewSummary`, `deliveryEstimate`, `breadcrumb`, `related` from same department | G6, §8.2 |
| `POST /api/store/coupons/validate` | New: code + subtotal → discount preview or reason | G5 |
| `POST /api/store/orders` | Accept `shippingMethod`, `paymentMethod`, `idempotencyKey`; link `customerId` to the session user when signed in; return `payment` intent for the redirect flow | G1, §8.4 |
| `GET /api/store/orders/:orderNo` | Require owning session, signed token, or `email` query match | G3 |
| `POST /api/store/orders/:orderNo/pay` | New: retry or confirm payment for a pending order | G1 |
| `GET /api/store/orders/:orderNo/track` | New: status timeline, carrier, tracking number | §8.5 |
| `POST /api/store/orders/:orderNo/returns` | New: create a return request for a delivered order | §8.6 |
| `GET /api/store/pages/:slug` | New: published content page + sibling links | G8 |
| `POST /api/store/newsletter` | New: capture opt-in | G12 |
| `POST /api/store/contact` | New: contact message | §8.6 |
| `GET/POST /api/account/addresses` | New: address book CRUD | G2 |
| `GET/POST/DELETE /api/account/wishlist` | New: server wishlist | G7 |
| `POST /api/store/reviews`, `GET` on product | New: moderated reviews | G7 |
| `GET /api/account` | Extend with `activeOrder`, `addressCount`, `wishlistCount`, `returnableOrders` | §8.6 |

Schema additions (additive migrations only): `addresses`, `wishlist_items`, `reviews`,
`return_requests`, `newsletter_subscribers`, `contact_messages`, plus `orders.user_id` and
`orders.email_token_hash`. Every one of these is readable/writable by admin later; none touches
existing admin screens now.

---

## 12. Client state

| Concern | Store | Notes |
|---|---|---|
| Catalogue queries | TanStack Query `["store","catalog",filters]` | 60s stale, keep previous data on filter change |
| Product | `["store","product",slug]` | Prefetch on card hover and on tap-down |
| Session | `["session"]` (exists) | Drives header and account guards |
| Bag | `localStorage` + context (exists) | Add server merge on sign-in |
| Wishlist | localStorage for guests, server for buyers | Merge on sign-in |
| Recently viewed | localStorage, last 8 slugs | Render only when non-empty |
| Checkout draft | `sessionStorage` | Survives refresh, cleared on success |
| Toasts | `notch-toast` | One per mutation |

---

## 13. Cross-cutting requirements

**Accessibility (AA).** Skip link; visible focus everywhere; drawer and filter modal trap focus and
close on Esc; `aria-live` on bag count and coupon result; form fields labelled with errors tied via
`aria-describedby`; 44px touch targets; contrast checked on `muted` and `subtle` text.

**Performance.** Route-level code splitting; `ProductArt` and images lazy-loaded below the fold;
font subset already in place; LCP under 2.5s on 4G for `/`, `/shop`, `/product`; JS under 200KB
gzipped per funnel route.

**SEO.** Per-route `<title>`, description and OG tags; canonical URLs; `Product` and `BreadcrumbList`
JSON-LD; `sitemap.xml` and `robots.txt` generated from active products and published pages; either
prerender the four funnel routes at build or serve a meta-injected shell, because an SPA with one
`index.html` will not rank.

**Mobile.** Mobile web is the primary target. Sticky add-to-bag, drawer navigation, filter sheet,
thumb-reachable primary actions, no horizontal scroll on any funnel page.

**Security and privacy.** Fix order enumeration (G3); rate-limit checkout, coupon validation and
auth; idempotency keys on order creation; never log card data; provider handles instruments; order
emails contain a signed lookup token, not a guessable number; marketing opt-in explicit.

**Analytics.** Events: `view_item_list`, `view_item`, `add_to_cart`, `remove_from_cart`,
`begin_checkout`, `add_payment_info`, `purchase`, `sign_up`, `add_to_wishlist`, `search`. One funnel
dashboard in admin Analytics reads the same order data.

**Email.** Receipt on order placed, paid confirmation, shipped with tracking, review request 7 days
after delivery. Transactional only in v1; provider decision pending (§17).

---

## 14. Build order

| Phase | Scope | Exit criteria |
|---|---|---|
| F0 Foundation | 404, error boundary, skeleton/empty primitives, route splitting, SEO shell, newsletter + content page endpoints | Unknown URL shows 404; every page has a title; content page renders from admin |
| F1 Discovery | Header mega-menu, search suggestions, `/shop/:category`, facets, load more, recently viewed | A deep link with filters restores the exact grid; department pages have copy and counts |
| F2 Product and bag | Gallery, stock states, delivery estimate, reviews summary, `/cart` page, coupon pre-validation, wishlist (local) | Add/remove/coupon all reflect immediately; empty bag suggests products |
| F3 Checkout and payment | Three-step checkout, address handling, shipping methods, provider payment, idempotency, confirmation, receipt email | A test payment produces a `paid` order that appears in admin with correct stock and discount |
| F4 Account | Overview, orders, order detail, addresses, wishlist sync, profile, guest→account claim | A buyer sees all their orders across devices; a guest order is claimed at sign-up |
| F5 Post-purchase | Tracking, returns, review submission, contact, help/FAQ content pages | A delivered order can be tracked and returned end to end; a review reaches admin moderation |
| F6 Hardening | A11y audit, perf budget, analytics, sitemap, Playwright checkout test, cross-browser | Lighthouse 90+ on funnel routes, AA pass, checkout test green in CI |

F3 depends on the payment provider decision (§17). F4 depends on F3 writing `orders.user_id`.

---

## 15. Success metrics

- Landing → product click-through ≥ 35%.
- Product → add to bag ≥ 12%.
- Bag → checkout start ≥ 55%.
- Checkout completion ≥ 60% of started checkouts.
- Guest → account conversion ≥ 15% within 30 days of first order.
- Return rate requested online ≥ 80% of returns (rest via support).
- Funnel pages: LCP < 2.5s, CLS < 0.1, error rate < 0.5%.

---

## 16. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Payment provider integration slips | High | Ship COD first; provider behind one adapter interface so it can swap |
| No real product photography | Medium | `ProductArt` fallback is already good; commission one shoot before public launch |
| Name clash with the existing OpenCart product | Medium | Legal check before public release (already flagged in `prd.md`) |
| Catalogue too small to fill the landing sections | Medium | Sections render only with data; seed has 6 departments × 8 products |
| Guest checkout without email delivery | High | Receipt email must land in F3; confirmation page is not enough |
| Order enumeration before G3 is fixed | High | Fix in F3, before any real order exists |

---

## 17. Decisions and open questions

### Needs a decision before F3

1. **Payment provider.** Razorpay fits INR, UPI and COD; Stripe fits the original PRD. Which one?
2. **Guest checkout.** Keep guest checkout (recommended, it is already built) or require an account?
3. **Product imagery.** Continue with generated `ProductArt`, or wait for a photography set?
4. **Email provider.** Resend, Postmark, or SES for receipts and review requests?

### Needs a decision before F4

5. **Wishlist v1.** Include (recommended, it is cheap) or defer to v2?
6. **Reviews.** Open submission with moderation, or verified-buyers-only?
7. **Returns.** Self-serve request only, or self-serve with automatic refund approval thresholds?

### Already decided

- Six departments, one optional level of sub-collections.
- Money stays integer cents, INR, `formatCents`.
- Buyer and seller share one auth surface and one origin.
- Admin is not modified by this plan; new tables are additive and admin-safe.

---

## 18. Out of scope for this document

Component-level design files, exact copy decks, provider SDK wiring, migration SQL, and any change
under `admin/`. Those follow phase approval.
