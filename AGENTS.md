# AGENTS.md

Guidance for AI coding agents (and humans) working in this repo. `CLAUDE.md` is a symlink to this file. User-facing documentation lives in [README.md](README.md).

## What this is

Corpus (formerly Finmaxxing) is a private portfolio and goal tracker for Indian investors. Users sign in with Google and record goals, investments (mutual funds and stocks/ETFs), buy/sell transactions and goal allocations. The app shows current value, gains, XIRR, inflation-adjusted goal targets and required SIPs, using live quotes from MFAPI (mutual funds) and Yahoo Finance (stocks/ETFs).

It runs in production on Vercel against a libSQL (Turso) database with real user data. Every change must keep that deployment and that data working.

Stack: Next.js 16 App Router (React 19, Server Components first), tRPC 11 for mutations, Better Auth with Google, Drizzle ORM on SQLite/libSQL, Tailwind CSS 4 + shadcn/ui, Vitest, Bun.

## Critical instruction

Do not start long-running servers (`bun run dev`, `bun run start`, `bun run preview`, `bun run db:studio`, `next dev`, `next start`) unless the user explicitly asks for it in the current task. When asked to run the app, use a free port, run it in the background, and stop it when done.

## Environment

- Use Bun for scripts and dependencies (`bun install`, `bun add`). Commit `bun.lock`.
- Configuration comes from `.env` (copy `.env.example`), validated in `src/env.js`: `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_GOOGLE_CLIENT_ID`, `BETTER_AUTH_GOOGLE_CLIENT_SECRET`, `DATABASE_URL`, `DATABASE_AUTH_TOKEN`.
- Local database: `DATABASE_URL="file:./db.sqlite"`, then `bun run db:push`.
- `SKIP_ENV_VALIDATION=1` skips env validation (CI uses it for builds).
- Never commit `.env`, `db.sqlite*`, `.next/` or `node_modules/`.

## Commands

| Task | Command |
| --- | --- |
| Lint + typecheck + unit tests (pre-commit gate) | `bun run check` |
| Unit tests only | `bun run test` |
| Typecheck only | `bun run typecheck` |
| Production build | `bun run build` |
| Format | `bun run format:write` (check: `bun run format:check`) |
| Apply schema to `DATABASE_URL` | `bun run db:push` |
| Bundle analysis (Turbopack) | `bunx next analyze` |

Run `bun run check` before every commit and do not commit if it fails. Also run `bun run build` when touching routing, layouts, server/client boundaries, auth or env handling.

## Architecture

```
src/app/
  layout.tsx            root: fonts, metadata, pre-paint theme script (no client providers)
  page.tsx              public landing + Google sign-in
  opengraph-image.tsx   generated OG image
  (app)/                signed-in area; layout.tsx renders the AppShell
    layout.tsx          checks the session, renders sidebar / mobile nav
    loading.tsx         skeleton shown while a page's data loads
    error.tsx           error boundary
    dashboard/ investments/ transactions/ goals/ allocations/ assumptions/ instructions/
  _components/          app shell, nav, stat cards, Amount, tables, empty states
    forms/              create/edit forms per entity, lazily loaded inside dialogs
  api/auth/[...all]     Better Auth handler
  api/trpc/[trpc]       tRPC HTTP endpoint
  api/data              JSON backup export (GET) / import (POST)
src/components/ui/      shadcn/ui primitives (button, card, dialog, sheet, table, ...)
src/lib/                pure logic, unit tested, safe on client and server
  portfolio.ts          XIRR, goal projection, SIP needed, holdings, goal progress
  format.ts             INR / percent / date formatting and parsing
  quote-sources.ts      MFAPI vs Yahoo selection, ticker candidates, response parsing
  backup.ts             backup schema + serialization
  investments.ts        investment types
src/server/
  db/schema.ts          Drizzle schema (source of truth; no committed migrations)
  db/index.ts           libSQL client
  api/                  tRPC init (trpc.ts), routers/ for goals, investments, transactions, allocations
  better-auth/          auth config; server.ts has getSession / requireSession
  portfolio-data.ts     per-request cached loaders used by pages (React cache)
  investment-market-quotes.ts, mfapi.ts, yahoo-finance.ts   cached quote fetching
  data-backup.ts        export/import against a given database
src/trpc/react.tsx      tRPC React client + withTRPC() used by the lazy form modules
```

How data flows:
- Pages are Server Components. They call `requireSession()` and the loaders in `src/server/portfolio-data.ts`, which query Drizzle directly and compute view data with `src/lib/portfolio.ts`. There is no client-side data fetching for page data.
- Mutations go through tRPC from the form components (`src/app/_components/forms/`), then call `router.refresh()`. The assumptions page uses a server action.
- The tRPC client and react-query are not mounted globally; each lazily loaded form module wraps itself with `withTRPC`. Keep it that way so they are not in every page's bundle.
- Quote fetches go through `getInvestmentMarketQuotes`: MFAPI uses `fetch` with `next.revalidate` (30 min), Yahoo uses one batched request wrapped in `unstable_cache` (5 min). Both have timeouts and fall back to the saved NAV. Never call quote APIs with `cache: "no-store"` from a page render.

## Invariants

**Environment variables.** Do not rename or remove `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_GOOGLE_CLIENT_ID`, `BETTER_AUTH_GOOGLE_CLIENT_SECRET`, `DATABASE_URL` or `DATABASE_AUTH_TOKEN`; production on Vercel depends on these names. New variables go in `src/env.js` and `.env.example`.

**Database.**
- The schema lives in `src/server/db/schema.ts` and is applied with `drizzle-kit push`; this repo does not commit generated migrations.
- App tables keep the `finmaxxing_` prefix even after the rename. Better Auth tables are `user`, `account`, `session`, `verification`. Do not rename tables or columns.
- Schema changes must be additive and safe for `drizzle-kit push` on the existing production database: new nullable columns or columns with defaults, new tables, new indexes. No drops, renames or type changes without an explicit migration plan agreed with the user. Call out any schema change in your summary.
- Every query and mutation must be scoped to the signed-in user (`userId`). Keep per-user isolation in routers, loaders and the backup import.

**Money and numbers.**
- Money is stored as integer minor units (paise): `targetAmountMinor`, `monthlySipMinor`, `amountMinor`. Convert at the edges with `parseMoneyInput` / `Math.round(x * 100)`; never store floats for money.
- Rates and allocation percentages are ratios (`0.06`, `0.7`), shown as percentages.
- Display money with `src/lib/format.ts` (`money()`, `formatInrFull`, `formatInrCompact`): `₹` with Indian grouping (`₹12,34,567`) and K/L/Cr compact units, rendered through `<Amount>` so the exact value is available on hover. Do not hand-roll `toLocaleString` for money in components.
- Transaction dates are stored at UTC midnight; format dates with `formatDate` (UTC) so they never shift a day.
- XIRR and goal math belong in `src/lib/portfolio.ts` with tests, not in components.

**Auth.**
- Never add an auth bypass, test user, or debug login path to committed code. Protected pages call `requireSession()` themselves (the layout check alone is not enough).
- To test signed-in pages locally, insert a `user` and `session` row into your local database with a throwaway script outside the repo and send the signed `better-auth.session_token` cookie (`<token>.<base64 HMAC-SHA256(token, BETTER_AUTH_SECRET)>`, URL-encoded).

**Backups.** The backup format is versioned (`formatVersion: 1`). Imports must keep accepting older files, including `app: "finmaxxing"`. Update `src/lib/backup.ts` and its tests together.

## Conventions

- Prefer Server Components; add `"use client"` only for interactivity, and keep client components small. Render icons in server components with `@phosphor-icons/react/ssr` where possible.
- Reuse `src/components/ui/` and `src/app/_components/` before adding new abstractions. Add shadcn components with the CLI, then check imports point at `@/lib/utils`.
- Use `import type` for type-only imports (`no-import-type-side-effects` is enforced): an inline `import { type X }` keeps a side-effect import and can pull server code into the client bundle.
- Pure logic gets Vitest tests next to the code (`*.test.ts`).
- Clear, imperative commit messages; one logical change per commit.
