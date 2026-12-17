# BTCSCAM.COM

**Community-verified crypto-scam intelligence.** A newsroom + community platform to expose scams, verify reports, and protect the community.

> ⚠️ This is a scam-**awareness** project — journalism and defense. It is not, and must never be presented as, a scam. Footer everywhere: *Not financial advice · Verify everything.*

## Features

- **Newsroom** — investigations, alerts, scam database, magazine, ScamCast, The Rug Report newsletter
- **Archive** (`/archive`) — every published story and every alert issued, by month, with search.
  Setting a story's status to *archived* takes it off the front page and news lists but keeps it
  readable in the archive; nothing has to be deleted to retire it
- **TL;DR on every story** — a button under the headline opens the short version in plain language:
  the gist, three points and what to do. Editors write it in the article form (first line is the gist,
  `- ` lines are points, a `> ` line is the advice); `prisma/tldr.json` holds the ones written for the
  stories already published
- **Story covers** — drawn as SVG by `node scripts/build-covers.mjs` from `scripts/covers/` (a shared
  frame, a library of motifs, and one spec line per story giving its caption and figure). They are
  original work in one house style, so there is no licence to track. `prisma/covers.json` maps each
  story to its cover
- **Community forum** — reddit-style threads, nested comments, voting
- **Report-a-Scam portal** — public intake → staff triage → linked database entries
- **Scam Database** — community-verified entries with a live Threat Board
- **Store** — merch with a cart, crypto-only checkout, and order tracking
- **Donations & film fundraiser** — crypto-only (on-chain address + QR)
- **Consultation desk** — victim support / recovery guidance intake
- **Watchdesk chat** — the chat bubble on every public page stores what a visitor sends; staff with
  `consult.handle` or `report.triage` read and answer it in the console (`/admin/chat`), and the reply
  shows up in the visitor's bubble
- **Staff area** — Editor Desk, Manager Console, and an Admin Panel with full **RBAC**:
  roles (member → contributor → copywriter → editor → manager → admin), plus per-user
  privilege **grant/revoke** on top of role defaults, ban/deactivate, and an audit log.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4 · Prisma 6 · PostgreSQL ·
custom JWT auth (`jose` + `bcryptjs`).

## Design system

Fraunces (headlines) · Geist (interface and body) · IBM Plex Mono (addresses, hashes, amounts).
Tokens and helpers live in `src/app/globals.css`; shared pieces in `src/components/ui.tsx`.

- Two themes. Dark charcoal is the default for every visitor; the switch in the header changes to a
  neutral white-and-grey light theme and remembers the choice. Neither follows the device setting.
- One page width: wrap a page in `.page` (or `<Container>`) and open it with `<PageHeader>`.
- Sections use `<SectionHeader>`; lists use `ArticleRow` / `ArticleCard`; filters use `<FilterChip>`.
- Sentence case everywhere. Capitals only in the small labels (`.kicker`, `.eyebrow`, `<Tag>`).
- Hairline borders (`border-rule`), square corners. Bitcoin orange is the signature: the wordmark,
  the rule under section titles, page-label markers, and the `brand` button (header Report button,
  the one action on a dark band). Everyday buttons are ink. Red is for severity; green is for verified.
- Navigation for the header, phone menu and footer comes from `src/lib/nav.ts`.
- The site icon (an orange shield carrying the Bitcoin B, on charcoal) is drawn by
  `node scripts/build-icons.mjs`, which writes `src/app/icon.svg`, `favicon.ico`, `apple-icon.png` and
  the home-screen icons in `public/icons/`.

## Local development

```bash
pnpm install

# Postgres (Docker) — or point DATABASE_URL at any Postgres
docker run -d --name btcscam-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_USER=postgres \
  -e POSTGRES_DB=btcscam -p 5432:5432 postgres:16

# create .env with DATABASE_URL=postgresql://postgres:postgres@localhost:5432/btcscam
# and AUTH_SECRET (openssl rand -base64 32)
pnpm db:push              # create tables
pnpm db:seed              # load sample content + dev accounts
pnpm dev                  # http://localhost:3000
```

### Dev accounts (password `watchtower`)

| Email | Role |
|---|---|
| `admin@btcscam.com` | Administrator |
| `mokafor@btcscam.com` | Editor |
| `jmanager@btcscam.com` | Manager |
| `dpatel@btcscam.com` | Copywriter |
| `chainwatcher@btcscam.com` | Member |

## Content that reaches production at build time

The production database is never reseeded. Changes to stories already published go through small
scripts chained in the `build:vercel` script in `package.json` (the build command `vercel.json`
runs), each written to be safe to run again:

- `scripts/sync-schema.ts` — additive schema changes (new tables and columns).
- `scripts/sync-articles.ts` — the stories in `prisma/authentic-data.json` marked `batch`.
- `scripts/sync-article-extras.ts` — fills in a TL;DR where a story has none, and gives a story its
  drawn cover while it still shows one of the retired shared paintings. Anything an editor set by hand
  is left alone. `--dry-run` reports what it would change.

## Payments — crypto only

There is **no card processor**. Donations and store checkout display on-chain
addresses (BTC/ETH/USDT/USDC/XMR/XRP/TRX/CRYPT/OSM) with QR + copy, and record the
intent as *pending* until confirmed.

**The seeded wallet addresses are placeholders** (`PLACEHOLDER-…`). Replace them in
**Admin → Settings → Wallets** (or the `CryptoWallet` table) with real addresses
before accepting funds. Nothing can be misdirected while they remain placeholders.

## Deploy (Vercel)

1. Provision Postgres (Vercel Postgres / Neon) and set `DATABASE_URL` + `AUTH_SECRET` env vars.
2. Build command: `prisma generate && next build` (postinstall also runs `prisma generate`).
3. After first deploy, run `prisma db push` and `pnpm db:seed` against the prod database.
4. Add the `btcscam.com` domain in the Vercel project and point DNS at Vercel.
