# OpenCart — Seller Dashboard PRD

| Field | Value |
|---|---|
| Product | OpenCart — Seller / Admin Panel |
| File | `admin-panel-prd.md` |
| Version | 1.0 (draft) |
| Date | 2026-12-20 |
| Parent doc | `prd.md` |
| Status | Draft for review |

---

## 1. Overview

The Seller Dashboard is the back office of OpenCart. A seller or shop admin uses it to run the store:

- watch sales and traffic,
- handle orders,
- manage products, stock and content,
- manage customers,
- see money (invoices, transactions, reports),
- set discounts,
- change settings.

It is a React app (`apps/admin`) that reads data from the backend services through the API gateway. The reference design is the "Shoppers" dashboard in the attached image. We take its layout and features, not its brand.

## 2. Why build this first

The seller side comes before the storefront because:

1. A shop needs products in the database before a shopper can buy.
2. Orders can arrive from any channel. The seller must see and ship them.
3. Money and stock truth sit here. It lowers the risk of a broken checkout.
4. The admin app gives each backend service a first client and a real test.

## 3. Goals and Non-Goals

### Goals

1. A seller can set up a shop and add products in under 30 minutes.
2. A seller can see a new order and ship it from one screen.
3. A seller can read sales, traffic and repeat-customer data without an export.
4. Every screen works on a laptop at 1280 px and is usable at 768 px.
5. The dashboard loads in under 2 s cold, under 500 ms on a repeat visit.

### Non-Goals (v1)

- Multi-store per account.
- Premium plan and billing. The "Upgrade to Premium" card is a placeholder. It opens a short "coming soon" note. No billing code, no plan checks.
- Multi-warehouse stock. v1 keeps one stock number per product, plus one optional location name.
- Custom dashboard widget board (see §7; drag-and-drop from the "Add widget" modal).
- AI Assistant with real model calls in v1. The AI is a separate phase (Phase 2) and starts only after A0–A7 are done. See §6.12.
- Native mobile app.
- Team roles with fine-grained permissions (v1 has `owner`, `admin`, `support`).

## 4. Users

| Persona | Main jobs |
|---|---|
| Shop owner | Watch profit, set prices and discounts, read reports. |
| Shop admin | Add and edit products, process orders, manage stock. |
| Support agent | Find a customer or order, check status, issue a refund. |

## 5. Information Architecture

Left sidebar, top to bottom. Order follows the design.

```
Dashboard
Orders                    (badge: open orders)
Products
Customers
Content
Online Store
Finances   ▾
  Invoices
  Transactions
  Reports
Analytics
Discounts
────────────
Settings
Help & Support
Upgrade to Premium card
```

Top bar:

- Global search ("Search anything…") with a keyboard shortcut.
- Date-range picker.
- Theme toggle (light / dark).
- Notifications bell with unread count.
- User avatar menu (profile, logout).

Behaviour:

- The sidebar collapses to icons. State is saved per user.
- The active page has a highlight bar on the left.
- Sidebar menus that hold sub-pages (Finances) open in place.

## 6. Screens and Features

### 6.1 Dashboard

| Block | Content | Data source |
|---|---|---|
| KPI cards | Page Views, Visitors, Clicks, Orders. Each shows a value, a % delta and the last-period value. | Analytics service, Order service |
| Total Profit | Line/area chart with a hover tooltip (date, month value, last-month value). Shows total and % vs last period. | Order service (profit = revenue − cost) |
| Customers | Three bars with counts: Retailers, Distributors, Wholesalers. | Customer service |
| Best Selling Products | Table: ID (#83009), image, name, units sold, revenue, rating. Sortable. | Catalog + Order services |
| Most Day Active | Bar chart by weekday, peak day highlighted. | Analytics service |
| Repeat Customer Rate | Gauge with %, target line and "Show details" link. | Analytics service |
| AI Assistant | Card with 4 tool cards and a chat box. Phase 2 — see §6.12. v1 shows the card as a preview with a "Phase 2" note. | none in v1 |
| Toolbar | Date range, "Last 30 days" quick pick, "Add widget", "Export" (CSV of the visible data). | all |

KPI card rule: green arrow when up, red arrow when down. Show "vs. N last period" in small text.

#### Add Widget drawer

A right-side drawer that lists the dashboard's widgets, each with an illustrated preview, a short description, a tag and a drag handle:

- Core cards — Page Views, Visitors, Clicks and Orders. These mirror the KPI row: hovering a KPI card reveals a remove button, and the drawer lists it with a "Drag" pill so it can be dropped back.
- Traffic Overview — page views, visitors and clicks with period deltas. Tag: Audience Insights.
- Dashboard Overview — the headline metrics in one card. Tag: Performance.
- Orders Performance — order volume and conversion. Tag: Operations.
- Trend Analysis — profit movement against the previous period. Tag: Strategy.
- Customer Segmentation — retailers, distributors and wholesalers. Tag: Audience.
- Best Sellers — top products by revenue. Tag: Merchandising.
- Repeat Customer Rate — repeat buyers against target. Tag: Retention.

Behaviour: a widget is added by dragging its card out of the drawer and dropping it on the dashboard. The drawer slides away while dragging, a placeholder marks where the widget will land (KPI cards return to their row; added widgets slot in with the dashboard cards), and the floating preview follows the cursor; Escape cancels the drag. Cards can also be added with Enter for keyboard users. Placed widgets render live dashboard data inline with the existing dashboard cards — there is no separate widget panel — and can be reordered by dragging their handle or removed from the tile header. The layout and removed cards persist per user.

### 6.2 Orders

- Table: order no., date, customer, items, total, payment state, fulfilment state, channel.
- Filters: status, payment, date, channel. Search by order no. or email.
- Row opens an order page: lines, totals, address, payment, event history, notes.
- Actions: mark as shipped (with carrier and tracking no.), cancel, refund, print packing slip.
- Bulk actions: export, mark shipped, print.
- The open-order count feeds the sidebar badge.

### 6.3 Products

- List: image, name, SKU, price, stock, status (draft / active / archived), category.
- Create and edit form: name, slug, description (rich text), images (upload or URL), price, compare-at price, cost, SKU, stock, weight, category, tags, SEO fields.
- Variants: size, color, other options. Each variant has its own SKU, price and stock.
- Stock: set quantity, get a low-stock warning at a threshold per product.
- Bulk edit: price, status, category. CSV import and export.
- Archive instead of delete when an order points to the product.

### 6.4 Customers

- List: name, email, orders, total spent, last order, segment (Retailer / Distributor / Wholesaler), tags.
- Detail: profile, addresses, order history, notes, segment, consent flags.
- Actions: add tag, change segment, export, anonymise (privacy request).

### 6.5 Content

- Pages (about, terms, shipping policy), blog posts, navigation menus.
- Simple editor with draft and publish. No version history in v1.

### 6.6 Online Store

- Store profile: name, logo, contact, currency, region, time zone.
- Domain: default subdomain plus a custom domain field.
- Payment provider connection and test/live switch.
- Shipping zones and flat rates.
- Checkout options: guest checkout on/off, terms checkbox.

### 6.7 Finances

| Page | Content |
|---|---|
| Invoices | Invoice list and detail. Status (paid, open, void). Opens a hosted invoice page in the browser. PDF download comes later. |
| Transactions | Payment log: date, order, provider ref, amount, fee, net, state. Filters. |
| Reports | Sales by period, by product, by category, by channel. Profit report. Tax summary. Export CSV. |

All money shows in the store currency, with cents kept exact (integer cents in the data).

### 6.8 Analytics

- Traffic: page views, visitors, sources, device split.
- Funnel: product view → add to cart → checkout start → paid. Show drop-off.
- Cohorts: repeat purchase by month.
- Date range and comparison to the last period. Export.

### 6.9 Discounts

- List: code, type (percent / fixed / free shipping), value, min spend, usage limit, used, window, status.
- Create and edit form with a live preview of the discount.
- Rules: per customer limit, first-order only, product or category scope.

### 6.10 Settings

- Profile and password, two-factor toggle.
- Team: invite users, set role (`owner`, `admin`, `support`), remove users.
- Notifications: which events send email (new order, low stock, refund).
- Taxes: rate table by region.
- Integrations: payment, email, analytics keys.
- Danger zone: export all data, close shop.

### 6.11 Help & Support

- Search help articles, contact form, system status link.
- Show app version and a "copy diagnostics" button.

### 6.12 AI Assistant (Phase 2 — after A0–A7)

This panel sits on the Dashboard, right column, under Repeat Customer Rate. Build it last. It needs clean order, product, customer and analytics data from the earlier steps. Bad data gives bad answers.

#### Layout (from the reference image)

- Header: "AI Assistant" on the left, expand icon on the right (opens a full page).
- Four tool cards in a 2 × 2 grid. Each card has a round icon, a label and a hover state:
  - SEO Writer — blue pen icon.
  - Sales Insight — purple pie icon.
  - Fraud Detection — green shield icon.
  - ADS Insight — orange trend icon.
- Chat bar: attach button (left), input "Ask me anything…", mic button, send button (blue arrow).

#### Tools

| Tool | What it does | Input | Output | Side effect |
|---|---|---|---|---|
| SEO Writer | Writes a page title, meta description and product copy. | Product ID, tone, keywords | Draft text | Fill the product form fields. Seller must press Save. |
| Sales Insight | Explains what moved: best day, top product, drop in orders, repeat rate. | Date range | 3–5 short points and one suggestion | None (read only) |
| Fraud Detection | Scores an order for risk (new customer, odd amount, many tries, address mismatch). | Order ID or open list | Score 0–100, reasons, suggested action (hold / review / release) | Sets a flag on the order. No auto-cancel. |
| ADS Insight | Reads traffic and channel data and suggests where to spend. | Date range, channel | Channel table with spend advice | None (read only) |

#### Chat behaviour

- The chat answers questions about the shop: "How many orders last week?", "Which product lost sales?" It calls a read-only tool for data and writes the answer in plain words.
- Answers show the data window and a link to the screen that holds the source data.
- Attach: a CSV or image may be added for context. Limit 10 MB.
- Mic: speech to text in the browser. It only fills the input. No auto-send.
- Every answer has a thumbs up / down control. Feedback is stored for review.

#### Rules

- The AI reads through a narrow API, not the database. Each read has a role check.
- No write without a human: AI fills a form or sets a flag. It never charges, refunds, ships or deletes.
- Answers show "AI can make mistakes. Check the numbers." near the chat bar.
- Prompts and answers are logged for 30 days, with the user ID and the request ID.
- Rate limit: 20 chats per user per hour. Show a clear message on the limit.
- Cost guard: cap tokens per answer and per day. Stop the feature and show a notice when the cap is hit.
- Privacy: send only the data the task needs. Never send names, emails, phone numbers, addresses or payment data. Use IDs, amounts, counts, dates and grouped numbers.

#### Data the model may see

| Tool | Sent | Not sent |
|---|---|---|
| SEO Writer | Product name, current copy, category, tags, price | Customer data, supplier cost |
| Sales Insight | Date range, totals, counts, top product IDs and names, repeat rate | Customer records |
| Fraud Detection | Order ID, amount, item count, customer age in days, billing/shipping country match, payment attempt count | Name, email, address, card data |
| ADS Insight | Channel, visits, orders, spend, conversion rate | Customer records |
| Chat | The question, plus the result of one read-only query | Raw customer rows |

#### Provider — Gemini API

All AI work goes through the Gemini API. Use one thin `ai-service` module in `packages/shared` (or a small `services/ai`). It has three calls: chat, text write (SEO), and score (fraud). Use JSON output mode for the tool calls, so the reply matches a Zod schema.

- Key: `GEMINI_API_KEY`. Set it on the server only. The browser never sees it.
- Model: one current Gemini flash model for chat and writing. Use a cheaper model for bulk work if cost matters.
- Keep the key out of commits. Put it in `.env.local` and in the host's secret store.
- Use the paid tier, so prompts are not used to train models. Say this in the privacy note.
- The module has one interface. A different provider can replace Gemini later without a UI change.

#### Done when

- All 4 tools return useful output on seeded data.
- Fraud score matches a manual check on 20 test orders.
- No AI action writes money or order state.
- The chat answers 10 fixed test questions with the right numbers.

## 7. Cross-Cutting Requirements

| Area | Requirement |
|---|---|
| Auth | Better Auth: email and password login, session cookie, 2FA. Session timeout after 8 h idle. See `prd.md` §9.6. |
| Roles | `owner` sees all. `admin` sees all except team and billing. `support` sees orders, customers, help. |
| Empty states | Every table and chart has a clear empty state with a next action. |
| Loading | Skeletons for cards and tables. No layout shift. |
| Errors | Inline message with a retry. A global toast for write actions. |
| Forms | Client and server checks (Zod on both sides). Field errors under the field. |
| Tables | Sort, filter, page, page size, column hide/show, CSV export. |
| Design tokens | One palette, one type scale, 8 px spacing grid. Dark mode from the same tokens. |
| Accessibility | WCAG 2.1 AA. Full keyboard use. Charts have a text summary. |
| Confirm | Destructive actions ask for a confirm. Refund asks for the amount and a reason. |
| Audit | Write actions record user, time and before/after state. |

## 8. Design Notes (from the reference image)

- Light gray page background, white cards, soft shadow, 12–16 px radius.
- One accent color (blue) for primary buttons and the active nav item.
- Small colored badges for deltas and status.
- Sidebar is white; the product logo sits top left with a collapse icon top right.
- Charts are compact, with muted grid lines and one highlighted data point.
- "Upgrade to Premium" is a blue card at the bottom of the sidebar.

These are style rules, not content. Text, icons and data come from the real product.

## 9. Technical Plan

| Layer | Choice |
|---|---|
| App | React 18 + Vite + TypeScript, React Router |
| Data | TanStack Query, one API client from `packages/shared` |
| UI | Tailwind CSS + a small headless component set (Radix). Charts with Recharts. |
| Forms | React Hook Form + Zod |
| State | Server state in Query cache. UI state in a small store (Zustand). |
| Auth | Better Auth client + server helpers. httpOnly session cookie. Short JWT from `/api/auth/token` for API calls. |
| Tests | Vitest for logic, Playwright for login → product create → order ship |

Routes map to §5. Each service gets its admin endpoints in `prd.md` §5 and adds the ones this doc needs:

- Analytics service (new): `GET /analytics/summary`, `/traffic`, `/funnel`, `/cohorts`, `/top-products`.
- Catalog: `/products` CRUD, `/products/import`, `/products/export`, variants.
- Order: `/orders`, `/orders/:id`, `/orders/:id/ship`, `/orders/:id/refund`.
- Payment: `/transactions`, `/invoices`.
- Plus customers, discounts, content, store settings endpoints.

The Analytics service is new. `prd.md` does not list it. Add it there when this doc is approved.

## 10. Build Order

| Step | Content | Done when |
|---|---|---|
| A0 | App shell: sidebar, top bar, routing, theme, auth guard | Login works, all routes render |
| A1 | Dashboard: KPI cards, profit chart, best sellers, active days | Shows real data from seeded orders |
| A2 | Products: list, create, edit, stock | A product goes from draft to active |
| A3 | Orders: list, detail, ship, refund | An order goes from paid to shipped |
| A4 | Customers and Discounts | Both have list, detail and edit |
| A5 | Finances and Reports | Hosted invoice page opens, CSV export works |
| A6 | Analytics, Content, Settings, Help | All sidebar pages exist |
| A7 | Hardening: roles, audit, a11y, empty states, dark mode pass | AA check passes |
| A8 | AI Assistant (Phase 2) — only after A0–A7 pass | The 4 tools and the chat run on real store data |

Do not start A8 before A7 is green. The AI reads data that A0–A7 must create and clean first.

## 11. Success Metrics

- Time to add the first product < 5 min for a new seller.
- Order from "paid" to "shipped" in 3 clicks.
- Dashboard p95 load < 2 s.
- Support tickets about "where is my order" drop by 30% (order page shows status clearly).
- No refund without an audit record.

## 12. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Many screens, slow delivery | High | Build A0–A3 first. Add the rest behind menu items. |
| Chart data cost on large shops | Medium | Pre-aggregate daily in the Analytics service. Cache for 5 min. |
| Role gaps let support change money | High | Server-side role check on every write, not only in the UI. |
| Widget drawer adds scope | Low | v1 is a fixed set with saved layout. No drag-and-drop. |
| AI gives a wrong number or a wrong action | High | Read-only data tools, no writes without a human, show the data window, log every answer, test 10 fixed questions. |
| AI cost grows past budget | Medium | Token cap per answer, daily cap, 20 chats per user per hour. |

## 13. Decisions and Open Questions

### Resolved (2026-12-20)

| Question | Answer | Effect |
|---|---|---|
| Is "Upgrade to Premium" a real billing tier? | Placeholder only. | Card shows a "coming soon" note. No billing, no plan checks, no paywall. |
| Multi-warehouse stock in v1? | No. One stock number per product. | Product form has one stock field and one optional location name. Design the table so a warehouse table can be added later. |
| PDF invoices now? | Later. | v1 opens a hosted invoice page. No PDF library in v1. |
| Model provider for the AI Assistant? | Gemini API for all AI work. | `GEMINI_API_KEY` on the server. See §6.12. |
| Can the AI read customer personal data? | No. Only the data the task needs. | No names, emails, phone, addresses or payment data. See the table in §6.12. |

### Still open

1. Which rich-text editor for product description and content pages?
2. Who reviews the AI privacy table in §6.12 before A8 starts?

## 14. Out of Scope for This Document

Pixel-level mockups, exact copy, API payload shapes and database migrations. These get their own specs after approval.
