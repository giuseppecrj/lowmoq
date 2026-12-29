# LOWMOQ

Human-verified index of US small-batch hardware manufacturers (`lowmoq.org`). Buyer-first directory with a desktop ledger view.

## Stack

Next.js 16 App Router, React 19, TypeScript, IBM Plex Sans + IBM Plex Mono. Shop rows and blog posts are source data. Submissions, claims, and newsletter emails go to Postgres (`cursor-app.json`) on Node and on the Grok Build preview. On Cloudflare Workers the same `sql()` calls use the D1 binding `DB`. Locally, with `DATABASE_URL` unset and no D1 binding, `src/lib/db.ts` uses PGlite in `.pglite/`. Apply `migrations/d1/001_init.sql` to the D1 database before the Worker serves writes. `npm run build:cf` is the Workers build.

## Map

- `src/app/page.tsx` — directory. Default view is cards. `?view=ledger` is the desktop spec ledger. Filters are `src/lib/filter.ts` and live in the query string. The hero finder sets process and order quantity (`qty`). A shop matches a quantity when its published minimum is at or below that quantity. Unpublished minimums appear only with `unpublished=1`. MOQ bands stay an advanced filter and count published minimums only.
- `src/app/process/[slug]`, `src/app/state/[slug]`, `src/app/moq/[slug]`, `src/app/shop/[slug]`, `src/app/compare/*` — indexable landings. Comparison pages list live catalog shops. `src/app/sitemap.ts` and `src/app/robots.ts` list the public URLs. `/desk` and `/api` stay out of the sitemap. `src/worker.ts` is the Cloudflare Worker entry and 301s `www.lowmoq.org` to `https://lowmoq.org` with the same path and query before vinext handles the request. `src/proxy.ts` does the same host redirect for Next.js, and permanently redirects `/shop/<slug>&…` and `/blog/<slug>&…` to the clean path when the prefix is a real slug. Canonical tags use the apex URL and drop view-mode query params such as `?view=ledger`. Legacy `/notes` and `/notes/<slug>` URLs 301 to `/blog` and `/blog/<slug>`.
- `src/app/submit/page.tsx` — shop intake. Required fields are the shop website and a contact email. `POST /api/submissions`. `POST /api/claims` from a shop page.
- `src/app/partner/page.tsx` — featured listing and dispatch sponsorship. `POST /api/partner` writes `partner_inquiries`.
- `src/app/sourcing/page.tsx` — $149 sourcing shortlist for one part. `POST /api/sourcing` writes `rfq_leads` with `repeat_volume` set to `sourcing-149`. No payment on the site. No new table.
- `src/app/llms.txt/route.ts`, `src/app/llms-full.txt/route.ts`, and `src/app/rss.xml/route.ts` — agent summary, full catalog, and RSS. `GET /api/shops`, `GET /api/shops/{slug}`, `POST /api/mcp`, and `GET /openapi.json` are the public read API. `skills/lowmoq/` is the OpenCode skill. `public/skills/` is the HTTP catalog at `/skills/`. `public/og.png` is the social preview.
- `src/app/find/[slug]` — constraint pages with at least 3 matching catalog shops. `src/app/agents/page.tsx` — the agent guide.
- `POST /api/track/click` and `POST /api/rfq` write `outbound_clicks` and `rfq_leads`. Apply `migrations/d1/003_lead_events.sql` on D1. Local Postgres uses `migrations/005_lead_events.sql`.
- `src/app/desk/page.tsx` — ledger UI. `POST /api/desk` with `{ "token" }` must match `LOWMOQ_DESK_TOKEN` or `SHORTRUN_DESK_TOKEN` (timing-safe). No public read of emails. Never commit a token. The desk lists submissions, claims, subscribers, and partner inquiries.
- `src/data/shops.ts`, `src/data/shops-extra.ts` — the catalog. `src/lib/catalog.ts` — types. `src/lib/shop-schema.ts` — the rules `validate` enforces. Public MOQ copy says the minimum order is not published when the shop did not print a floor. Prototype availability is a separate field. Catalog notes still say classified. `/moq/*` lists published minimums only.
- `src/data/field-notes.ts` — blog posts. `src/app/blog` — the index and each post. `src/app/notes` 301s the old URLs. `POST /api/subscribe` writes `newsletter_subscribers`.
- Shortlist, compare, and the RFQ builder are client-side (`localStorage` key `lowmoq-shortlist`). When `rfqEmail` is verified, shop and find pages offer Email RFQ. Otherwise the RFQ links the shop website.
- `migrations/` — intake, newsletter, and partner tables. Do not put shop rows in the database. Approving a filing does not insert a public row. Approving a claim sets the Claimed & Verified mark and does not overwrite the published spec. Fresh D1 uses `migrations/d1/001_init.sql`. An existing D1 database also needs `migrations/d1/002_partner.sql` and `migrations/d1/003_lead_events.sql`.

## Commands

```bash
npm ci
npm run dev
npm run typecheck
npm run lint
npm run test
npm run validate
npm run build
npm run verify
npm run build:cf
```

`verify` runs typecheck, lint, validate, test, and build. It unsets `DATABASE_URL` so a foreign database is not migrated. Exit 0 is required before a commit. `build:cf` writes the Worker to `dist/server/index.js` and static assets to `dist/client`. Apply the D1 schema with `npx wrangler d1 execute lowmoq-db --remote --file=migrations/d1/001_init.sql` before the first Worker write. If that database was created before partner inquiries, also apply `migrations/d1/002_partner.sql`. Do not point those commands at the Postgres files in `migrations/`.

## Env

See `.env.example`. Names only: `LOWMOQ_DESK_TOKEN` and `SHORTRUN_DESK_TOKEN` (either opens the ledger), `DATABASE_URL` (platform-set in production; leave unset locally). Source: `https://github.com/giuseppecrj/lowmoq`.

## Catalog rules

Add or edit a shop only from that shop’s own site. Set `lastVerified` to the day you checked (`YYYY-MM-DD`).

- `minMoq` is a printed piece floor, with `moqBasis: "published"`. If they did not print one, pick the bucket you are filtering on and set `moqBasis: "classified"`. The notes must contain “classified”.
- `acceptsOneOffPrototypes` is true only when the site says prototypes or one-offs.
- `kind: "network"` is a marketplace that routes the job. A multi-plant manufacturer stays `floor`.
- `region`: NYC is the five boroughs (`city` is New York, Manhattan, Brooklyn, Queens, Bronx, or Staten Island). Northeast is New England, New York outside those cities, NJ, PA, and MD. South is the Census South. West is Mountain and Pacific, including ID and UT. Midwest is the rest of the US map in `shop-schema.ts`.
- MOQ bands are `1–10` (published floor ≤10), `11–50` (11 through 50), and `51+` (floor ≥51, slug `50-plus`). Unpublished floors are not placed in a band. Do not add a student or thesis label.
- Lead bands are derived from `typicalLeadTime`: the earlier of “day” or “week”, otherwise quoted. Do not hand-edit a separate lead field.
- Material families are derived from `materials`. Example URL: `?process=injection-molding&moq=50-plus&state=fl`.
- No reviews, star ratings, or customer counts. `rfqEmail` is allowed only when the shop’s quote page prints that address.
- Run `npm run validate` after every catalog edit.

## Design

Paper `#F5F4F0`, hairline `#D6D3CB`, ink `#141413`, graphite `#62605B`, signal `#E04F16` on active controls only. Square controls, 1px borders. No gradients, glass, drop shadows, or filler headlines.

## Host

The queue is Postgres because this published host does not keep a disk. The SQL in `migrations/` is what a Cloudflare D1 port should follow. Do not switch the live app to a file SQLite database. Canonical URLs use `https://lowmoq.org`. That host is metadata until DNS points at a deploy.

## Done

`npm run verify` exits 0. Secrets stay out of git. A shop you did not check does not get a row.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
