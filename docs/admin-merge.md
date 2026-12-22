# Merging the admin dashboard into the storefront

The seller dashboard used to be a second Vite app (`admin/`) on its own port, mounted by the
storefront's dev proxy at `/admin`. It is now a lazy-loaded route tree inside the storefront app:
one dev server, one bundle graph, one deployable.

```
Before                                After
frontend/  :5173  storefront          frontend/  :5173
admin/     :5174  dashboard  ──┐        ├── src/pages, src/components, …   storefront (public)
                               └─ /admin routes  src/admin/**            dashboard (protected)
```

## Route model

| Path                                                                                    | App        | Access                                         |
| --------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------- |
| `/`, `/shop`, `/product/:slug`, `/cart`, `/checkout`, `/order/:orderNo`, `/pages/:slug` | storefront | public                                         |
| `/login`, `/signup`                                                                     | storefront | public, shared by both sides                   |
| `/account`                                                                              | storefront | buyer session                                  |
| `/admin`, `/admin/*`                                                                    | dashboard  | seller session (`owner` / `admin` / `support`) |

`/admin/*` is mounted in [src/routes/app-routes.tsx](../frontend/src/routes/app-routes.tsx) as a
`React.lazy` import of `@/admin/app`, so the dashboard code and its chunk are only fetched when a
dashboard route is visited:

```tsx
const AdminApp = lazy(() =>
  import("@/admin/app").then((module) => ({ default: module.AdminApp }))
);

<Route
  path="/admin/*"
  element={
    <Suspense fallback={<AdminFallback />}>
      <AdminApp />
    </Suspense>
  }
/>;
```

Protection is layered:

1. `AppShell` ([src/admin/components/layout/app-shell.tsx](../frontend/src/admin/components/layout/app-shell.tsx))
   sends signed-out visitors to `/login` and buyers back to `/`.
2. `RoleGate` ([src/admin/components/common/role-gate.tsx](../frontend/src/admin/components/common/role-gate.tsx))
   re-checks the minimum role per screen and bounces to `/admin`.
3. Every admin API route still enforces roles server-side — the client guard is only a UX shortcut.

Signing in on the shared `/login` page as a seller lands on `/admin`; the buyer tab lands on `/`.

## What moved where

| Old                                                                                                        | New                                                                           |
| ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `admin/src/app.tsx`                                                                                        | `frontend/src/admin/app.tsx` (exports `AdminApp`, mounts the theme scope)     |
| `admin/src/routes/`                                                                                        | `frontend/src/admin/routes/` (login and buyer routes removed)                 |
| `admin/src/pages/`                                                                                         | `frontend/src/admin/pages/` (`login-page.tsx` and `account-page.tsx` removed) |
| `admin/src/features/`, `components/`, `constants/`, `stores/`, `types/`, `utils/`                          | `frontend/src/admin/…`                                                        |
| `admin/src/services/api-client.ts`                                                                         | `frontend/src/admin/services/api-client.ts`                                   |
| `admin/src/services/auth-client.ts`                                                                        | deleted — identical to `frontend/src/services/auth-client.ts`                 |
| `admin/src/utils/cn.ts`, `admin/src/components/common/brand.tsx`                                           | deleted — identical to the storefront copies                                  |
| `admin/src/styles/index.css`                                                                               | `frontend/src/admin/styles/admin.css` (scoped rewrite, see below)             |
| `admin/src/main.tsx`                                                                                       | deleted — providers come from `frontend/src/main.tsx`                         |
| `admin/index.html`, `admin/vite.config.ts`, `admin/package.json`, `admin/components.json`, `admin/public/` | deleted                                                                       |

All relative-to-`admin/src` imports were rewritten from `@/…` to `@/admin/…`, except the three
modules that now resolve to the shared storefront copies (`@/services/auth-client`, `@/utils/cn`,
`@/components/common/brand`).

## Routing details that needed fixing

- `BrowserRouter basename="/admin"` is gone; the dashboard runs under the storefront router, so its
  `<Routes>` paths are relative (`index`, `orders`, `orders/:id`, …) and `NavItem.to` values carry
  the `/admin` prefix.
- Sidebar `isActive` treats `/admin` as the dashboard root.
- Every in-app link (`topbar`, order/customer/invoice detail pages, dashboard widgets, command
  palette entries) now points at `/admin/…`.
- The dashboard's catch-all redirects to `/admin`, not `/`.

## Theme and CSS

The two themes shared token _names_ with different values (`--surface`, `--background`, `--border`,
`--primary`, `--muted-foreground`, radii), so merging them naively would have let whichever
stylesheet loaded last win.

- **One Tailwind entry.** `frontend/src/styles/index.css` remains the only file importing
  `tailwindcss`. The dashboard's extra token mappings (`--color-surface-muted`, `--color-border-strong`,
  `--color-violet`, `--shadow-card`, `--shadow-pop`, …) were added to its `@theme inline` block.
- **Scoped values.** Dashboard token values live in `frontend/src/admin/styles/admin.css` under
  `.admin-shell` and `.dark .admin-shell`, imported by the lazy chunk. They never touch `:root`, so
  the storefront can't inherit them.
- **Scoped base rules.** Border colour, focus rings, selection colour, the `select` chevron and the
  thin scrollbars are scoped to `.admin-shell …`; print rules are scoped too.
- **Radii.** Tailwind's radius scale is a single global scale and the two apps disagreed (dashboard
  `rounded-md` = 12px, storefront `rounded-md` = 16px). The storefront scale is kept and the 32
  dashboard usages were rewritten to explicit arbitrary values (`rounded-[12px]`, `rounded-[20px]`, …)
  so each design is pixel-identical.
- **Chart palette.** `useChartPalette` reads CSS variables from `.admin-shell` instead of
  `document.documentElement`, since the dashboard tokens are scoped.
- **One theme owner.** The storefront `ThemeProvider` (localStorage `opencart-theme`) is now the
  single source of truth. The dashboard's `ui-store` no longer stores a theme; the topbar toggle and
  the chart palette subscribe to `useTheme()`.

## Auth and origins

The dashboard and the storefront now share one browser origin, so better-auth only has to trust
that origin. `trustedOrigins` in [backend/src/auth.ts](../backend/src/auth.ts) is now
`ADMIN_ORIGIN` + `BETTER_AUTH_URL`, plus the local dev/preview ports (`5173`, `4173`) when
`NODE_ENV=development`. The stale `:5174` entries are gone, and `ADMIN_ORIGIN` now means "public app
origin" — `http://localhost:5173` in dev, the deployed URL in production (see
`backend/.env.example`).

## Dependencies

`admin/package.json` was merged into `frontend/package.json` — the workspace list is now
`frontend`, `backend`, `shared`. Newly absorbed: `echarts`, `react-hook-form`,
`@hookform/resolvers`, `@radix-ui/react-dialog`, `-dropdown-menu`, `-popover`, `-switch`,
`react-day-picker`, `zod`, `zustand`. Deleted with the old app: `@radix-ui/react-label`, `-select`,
`-separator`, `-tooltip`, `date-fns` (unused).

## Running it

```bash
bun install
bun run dev            # storefront + dashboard on :5173, API on :4000
```

The dashboard is at http://127.0.0.1:5173/admin. Signed out, it sends you to `/login`; sign in with
the seeded seller (`admin@opencart.dev`, see `backend/.env.example`) and you land on the dashboard.
The separate `:5174` dev server and the `/admin` proxy entry in `frontend/vite.config.ts` are gone.

## Verification

- `bun run typecheck` and `bun run build` pass; the build emits the dashboard as its own lazy chunk
  (`app-*.js`, ~395 kB gzipped) plus a 7 kB scoped stylesheet, neither of which loads on the
  storefront.
- Headless Chrome walkthrough: storefront loads → `/admin` redirects to `/login` when signed out →
  seller sign-in lands on `/admin` with the dashboard shell → `/admin/orders` works on deep-link
  refresh (15 rows) → theme toggle flips dark mode inside the shell → returning to `/` restores the
  paper background with no admin styles left behind → zero dashboard modules requested on storefront
  load.

## Trade-offs

- An error in dashboard code now fails the storefront build, because it is the same TypeScript
  project.
- The dev server compiles dashboard modules too, so startup is a little slower than the storefront
  alone.
- Dashboard-only dependencies (`echarts` above all) are part of the same install and lockfile, even
  though the runtime chunk is lazy.
