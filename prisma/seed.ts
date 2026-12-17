import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { CRYPTO_METHODS } from "../src/lib/constants";
import { DEFAULT_NEWS_SOURCES } from "../src/lib/news-sources";

const prisma = new PrismaClient();

const DEV_PASSWORD = "watchtower";
const slug = (s: string) =>
  s.toLowerCase().replace(/['"]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80);

// ─── Authentic dataset ───
// Real, documented crypto-scam cases researched from primary sources (DOJ/SEC/OFAC/
// FBI-IC3/CFTC and reputable security vendors), then adversarially fact-checked.
// Produced by the `authentic-scam-data` research workflow; see prisma/authentic-data.json.
type AuthScam = {
  slug: string; name: string; type: string; chains: string[]; status: string;
  severity: string; summary: string; details: string; lossUsd: number;
  firstSeenYear: number; officialAction: string; sources: string[]; verdict: string;
};
type AuthArticle = {
  slug: string; title: string; dek: string; kicker: string; category: string;
  severity: string; readMinutes: number; sourceName: string; sourceUrl: string;
  tags: string[]; paras: string[];
  // Optional per-article art direction (used by the bulk archive set; the curated
  // articles instead resolve these from the ART map below).
  date?: string; author?: string; cover?: string; coverLabel?: string;
  // Newsroom batches added after launch carry a `batch` tag; scripts/sync-articles.ts
  // inserts those into an existing database without touching anything else.
  batch?: string; featured?: boolean;
};
type AuthAlert = { severity: string; title: string; chain: string; body?: string; sourceUrl?: string };
type AuthFigures = {
  figures: { label: string; value: string; source: string }[];
  todaysNumber: string; todaysNumberBasis: string; sources: string[];
} | null;
type Contributor = { username: string; displayName: string; role?: string; title?: string };
type AuthenticData = {
  scams: AuthScam[]; articles: AuthArticle[]; alerts: AuthAlert[]; figures: AuthFigures;
  contributors?: Contributor[];
};

const authentic = JSON.parse(
  readFileSync(join(__dirname, "authentic-data.json"), "utf8"),
) as AuthenticData;

// Each story's own illustrated cover, keyed by slug (drawn by scripts/build-covers.mjs).
const COVERS = JSON.parse(readFileSync(join(__dirname, "covers.json"), "utf8")) as Record<string, string>;

// Plain-language TL;DR for each story, keyed by its slug. Stored on the article as text.
const TLDR = JSON.parse(readFileSync(join(__dirname, "tldr.json"), "utf8")) as Record<
  string,
  { gist: string; points: string[]; action?: string }
>;
const tldrFor = (articleSlug: string) => {
  const t = TLDR[articleSlug];
  return t ? [t.gist, ...t.points.map((p) => `- ${p}`), ...(t.action ? [`> ${t.action}`] : [])].join("\n") : null;
};

// Public-record OFAC-sanctioned on-chain addresses, keyed by scam slug. These are
// published on the U.S. Treasury SDN list for the named, documented sanctioned actor
// (DPRK / Lazarus Group) — the only case where seeding real addresses is appropriate.
// Every other entry keeps an empty address list until on-chain evidence is verified.
const REAL_ADDRESSES: Record<string, string[]> = {
  // OFAC SDN designation (2022-04-14) of the Lazarus Group ETH address that received
  // the stolen Ronin Bridge funds. Source: U.S. Treasury / OFAC recent actions.
  "ronin-bridge": ["0x098B716B8Aaf21512996dC57EB0615e2383E2f96"],
};

// Per-article editorial dressing (author desk, public-domain cover painting, placement,
// recency). Content is authentic and verified; only the art direction is assigned here.
// Cover art is self-hosted under /public/covers (public-domain paintings downloaded from
// Wikimedia Commons) so images always load from our own CDN — no hotlink rate limits or
// blocked-out backgrounds. `painting()` maps the original Commons filename to that path.
const painting = (file: string, _width = 900) =>
  `/covers/${file
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}.jpg`;

async function main() {
  console.log("Resetting database…");
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.vote.deleteMany(),
    prisma.forumComment.deleteMany(),
    prisma.forumThread.deleteMany(),
    prisma.forumCategory.deleteMany(),
    prisma.savedArticle.deleteMany(),
    prisma.scamVerification.deleteMany(),
    prisma.scamReport.deleteMany(),
    prisma.scamEntry.deleteMany(),
    prisma.article.deleteMany(),
    prisma.alert.deleteMany(),
    prisma.orderItem.deleteMany(),
    prisma.order.deleteMany(),
    prisma.cartItem.deleteMany(),
    prisma.product.deleteMany(),
    prisma.donation.deleteMany(),
    prisma.consultationMessage.deleteMany(),
    prisma.consultationRequest.deleteMany(),
    prisma.chatMessage.deleteMany(),
    prisma.chatConversation.deleteMany(),
    prisma.stingOperation.deleteMany(),
    prisma.gathering.deleteMany(),
    prisma.scamArt.deleteMany(),
    prisma.mediaItem.deleteMany(),
    prisma.subscriber.deleteMany(),
    prisma.newsFeedItem.deleteMany(),
    prisma.newsSource.deleteMany(),
    prisma.marketTicker.deleteMany(),
    prisma.siteSetting.deleteMany(),
    prisma.cryptoWallet.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  const hash = await bcrypt.hash(DEV_PASSWORD, 10);
  // The admin account can carry its own password via the ADMIN_PASSWORD env var
  // (kept OUT of the repo — set it in the runtime env / Vercel project settings).
  // Falls back to the shared dev password when unset.
  const adminHash = process.env.ADMIN_PASSWORD
    ? await bcrypt.hash(process.env.ADMIN_PASSWORD, 10)
    : hash;

  console.log("Seeding users…");
  const u = async (
    username: string,
    displayName: string,
    role: string,
    title?: string,
    email?: string,
    pwHash: string = hash,
  ) =>
    prisma.user.create({
      data: {
        username,
        displayName,
        email: email ?? `${username}@btcscam.com`,
        passwordHash: pwHash,
        role,
        title,
        reputation: 0, // earned on-site, not seeded
        bio: title ? `${title} at BTCSCAM.COM.` : undefined,
      },
    });

  const admin = await u("admin", "Site Admin", "admin", "Administrator", "admin@btcscam.com", adminHash);
  const mara = await u("mokafor", "Mara Okafor", "editor", "Chief Investigations Editor");
  const dev = await u("dpatel", "Dev Patel", "copywriter", "Staff Reporter");
  const lena = await u("lvogt", "Lena Vogt", "copywriter", "Threat Intel Correspondent");
  const manager = await u("jmanager", "Jules Renner", "manager", "Community Manager");
  const member1 = await u("chainwatcher", "ChainWatcher", "member");
  const member2 = await u("satoshigrandma", "SatoshiGrandma", "member");
  const contributor = await u("hexdiver", "HexDiver", "contributor", "Volunteer Analyst");

  console.log("Seeding market ticker + settings…");
  // Real CoinGecko snapshot (2026-07-22). The ticker self-refreshes from CoinGecko
  // every 5 minutes at runtime (src/lib/ticker.ts) — these are just first-paint values.
  const prices = [
    ["BTC", 66249, 1.67], ["ETH", 1920.86, 1.26], ["SOL", 77.94, 0.32], ["XRP", 1.14, 2.64],
    ["BNB", 572.78, 0.41], ["DOGE", 0.073217, 1.76], ["ADA", 0.172733, 1.85], ["LINK", 8.61, 0.9],
  ] as const;
  for (const [symbol, priceUsd, changePct] of prices) {
    await prisma.marketTicker.create({ data: { symbol, priceUsd, changePct } });
  }
  // todays_number = latest authoritative annual crypto-fraud loss ÷ 365, from the
  // research desk's verified figures (basis stored in the seed log below).
  const todaysNumber = authentic.figures?.todaysNumber ?? "$25.5M";
  await prisma.siteSetting.createMany({
    data: [
      { key: "watchmen", value: String(await prisma.user.count()) },
      { key: "threatcon", value: "ELEVATED" },
      { key: "todays_number", value: todaysNumber },
    ],
  });

  console.log(`Seeding alerts… (${authentic.alerts.length})`);
  for (const a of authentic.alerts) {
    await prisma.alert.create({
      data: {
        severity: a.severity,
        title: a.title,
        chain: a.chain,
        // Keep the source link inside the body so nothing is fabricated and the
        // provenance travels with the alert.
        body: a.sourceUrl ? `${a.body ?? ""}${a.body ? "\n\n" : ""}Source: ${a.sourceUrl}`.trim() : a.body,
      },
    });
  }

  console.log(`Seeding articles… (${authentic.articles.length})`);
  const body = (paras: string[]) => paras.join("\n\n");

  // slug → art direction + publish date. Dates give the archive a real 2023→2026
  // span: each article is dated shortly AFTER the event it covers, so the timeline
  // stays internally consistent (no piece "reports" an event before it happened).
  // The earliest eligible story — the Nov 2023 fake-Ledger-app case — anchors the
  // site's start to 2023. A fallback keeps seeding resilient if the research set changes.
  const ART: Record<
    string,
    { author: { id: string }; cover: string; img: string; featured?: boolean; developing?: boolean; date: string }
  > = {
    "fake-ledger-app": { author: dev, cover: "[ painting: Massys — The Moneylender and his Wife ]", img: painting("Quentin_Massys_001.jpg"), date: "2023-11-20" },
    "inferno-drainer-story": { author: lena, cover: "[ painting: Bruegel — The Triumph of Death ]", img: painting("Pieter_Bruegel_d._Ä._037.jpg"), date: "2024-02-15" },
    "address-poisoning-guide": { author: contributor, cover: "[ painting: van Eyck — Arnolfini Portrait ]", img: painting("Van_Eyck_-_Arnolfini_Portrait.jpg"), date: "2024-05-28" },
    "deepfake-giveaways": { author: dev, cover: "[ painting: van Reymerswaele — Two Tax Collectors ]", img: painting("Marinus_Claesz._van_Reymerswaele_001.jpg"), date: "2024-06-25" },
    "zachxbt-genesis-heist": { author: manager, cover: "[ painting: Raphael — The School of Athens ]", img: painting("Sanzio_01.jpg"), date: "2024-09-10" },
    "bybit-hack-story": { author: lena, cover: "[ painting: Bruegel — The Fall of the Rebel Angels ]", img: painting("Pieter_Bruegel_the_Elder_-_The_Fall_of_the_Rebel_Angels_-_Google_Art_Project.jpg"), date: "2025-02-24" },
    "recovery-scam-guide": { author: mara, cover: "[ painting: Bosch — detail from a moral allegory ]", img: painting("Hieronymus_Bosch_051.jpg", 1400), date: "2025-08-18" },
    "prince-group-feature": { author: mara, cover: "[ painting: Bosch — The Garden of Earthly Delights ]", img: painting("The_Garden_of_earthly_delights.jpg", 1800), featured: true, date: "2025-10-15" },
    "crime-data-2026": { author: lena, cover: "[ painting: Friedrich — Wanderer above the Sea of Fog ]", img: painting("Caspar_David_Friedrich_-_Wanderer_above_the_sea_of_fog.jpg"), date: "2026-04-20" },
    "ftx-retrospective": { author: lena, cover: "[ painting: Holbein — The Ambassadors ]", img: painting("Hans_Holbein_the_Younger_-_The_Ambassadors_-_Google_Art_Project.jpg"), date: "2026-05-10" },
    // Older stories (2023) that extend the archive back toward the site's 2023 origin.
    "euler-finance-2023": { author: dev, cover: "[ painting: Monet — Impression, Sunrise ]", img: painting("Claude_Monet,_Impression,_soleil_levant.jpg"), date: "2023-03-25" },
    "atomic-wallet-2023": { author: lena, cover: "[ painting: Bruegel — The Triumph of Death ]", img: painting("Pieter_Bruegel_d._Ä._037.jpg"), date: "2023-06-15" },
    "ledger-connect-kit-2023": { author: contributor, cover: "[ painting: Holbein — The Ambassadors ]", img: painting("Hans_Holbein_the_Younger_-_The_Ambassadors_-_Google_Art_Project.jpg"), date: "2023-12-16" },
    // Recent stories (2026).
    "interpol-first-light-2026": { author: mara, cover: "[ painting: Bruegel — The Tower of Babel ]", img: painting("Pieter_Bruegel_the_Elder_-_The_Tower_of_Babel_(Vienna)_-_Google_Art_Project.jpg"), date: "2026-05-15" },
    "bitcoin-atm-scams-2026": { author: dev, cover: "[ painting: Rembrandt — The Night Watch ]", img: painting("Rembrandt_van_Rijn-De_Nachtwacht-1642.jpg"), date: "2026-07-18" },
    "coldcard-rng-exploit": { author: lena, cover: "Threat intelligence briefing", img: "/covers/coldcard-exposed.svg", date: "2026-07-31" },
  };
  const fallbackArt = { author: dev, cover: "[ editorial illustration ]", img: painting("Hieronymus_Bosch_051.jpg", 1400), date: "2024-01-01" };
  const at = (d: string) => new Date(`${d}T14:00:00Z`);

  // Author lookup by key, for articles that carry their own author assignment.
  const userByKey: Record<string, { id: string }> = {
    dev, lena, mara, manager, contributor, hexdiver: contributor, jmanager: manager, mokafor: mara,
    dpatel: dev, lvogt: lena,
  };
  // Outside bylines listed in the data file.
  for (const c of authentic.contributors ?? [])
    userByKey[c.username] = await u(c.username, c.displayName, c.role ?? "contributor", c.title);

  for (const a of authentic.articles) {
    const meta = ART[a.slug];
    // Prefer the article's own art direction (bulk archive set); else the curated
    // ART map; else a safe fallback.
    const author = (a.author && userByKey[a.author]) || meta?.author || fallbackArt.author;
    // The story's own drawn cover if it has one; else whatever art direction it carries.
    const drawn = COVERS[slug(a.title)];
    const coverImageUrl = drawn ?? a.cover ?? meta?.img ?? fallbackArt.img;
    const coverLabel = drawn ? "Illustration: BTCSCAM" : (a.coverLabel ?? meta?.cover ?? fallbackArt.cover);
    const date = a.date ?? meta?.date ?? fallbackArt.date;
    await prisma.article.create({
      data: {
        slug: slug(a.title),
        title: a.title,
        dek: a.dek,
        tldr: tldrFor(slug(a.title)),
        kicker: a.kicker,
        category: a.category,
        severity: a.severity,
        coverLabel,
        coverImageUrl,
        sourceName: a.sourceName || null,
        sourceUrl: a.sourceUrl || null,
        readMinutes: a.readMinutes,
        isFeatured: a.featured ?? meta?.featured ?? false,
        isDeveloping: meta?.developing ?? false,
        status: "published",
        authorId: author.id,
        viewCount: 0, // earned, not seeded
        publishedAt: new Date(Math.min(at(date).getTime(), Date.now())),
        body: body(a.paras),
        tags: a.tags,
      },
    });
  }

  // ── Standalone feature (not part of the researched scam dataset) ──
  // GitCafe / GitVault security dispatch. This is original editorial content for the
  // site's archive, dated to the events it describes (Nov 2025).
  await prisma.article.create({
    data: {
      slug: slug("How GitCafe closed a repository-hijack exploit with GitVault end-to-end encryption"),
      title: "How GitCafe closed a repository-hijack exploit with GitVault end-to-end encryption",
      tldr: tldrFor(slug("How GitCafe closed a repository-hijack exploit with GitVault end-to-end encryption")),
      dek: "GitVault encrypts every commit, branch and blob on the client before it touches a server — neutralising a whole class of repository-takeover attacks. GitCafe unveiled it at a Las Vegas meetup, then demonstrated it at SKINOX and across the DEFCON villages.",
      kicker: "Security Dispatch",
      category: "threat-intel",
      severity: "none",
      coverLabel: "gitcafe™ — official brand mark",
      coverImageUrl: "/gitcafe-cover.svg",
      sourceName: null,
      sourceUrl: null,
      readMinutes: 6,
      isFeatured: false,
      isDeveloping: false,
      status: "published",
      authorId: lena.id,
      viewCount: 0,
      publishedAt: at("2025-11-12"),
      body: body([
        "For most of Git's history, the server has been able to read everything you push to it. Repository contents, commit history, branch structure — all of it sits in the open on whatever host you trust, which means a compromised host, a leaked admin token or a malicious mirror can quietly rewrite or exfiltrate a project. In November 2025, the code-hosting platform GitCafe shipped a defence aimed squarely at that exposure: GitVault, an end-to-end encryption layer for Git.",
        "## What GitVault actually does",
        "GitVault encrypts objects on the client, before they leave the developer's machine. Commits, trees and blobs are sealed with keys the server never holds; the host stores and syncs ciphertext and can no longer read — or silently alter — the code it carries. The design goal is blunt: even a fully compromised GitCafe server should not be able to hijack a repository or forge its history, because it never has the plaintext or the keys to do so.",
        "The exploit class this closes is repository takeover through the host: an attacker who lands server-side access swapping objects, injecting commits, or poisoning a widely-mirrored dependency. With end-to-end encryption in place, tampering breaks verification on the client instead of shipping silently to everyone downstream.",
        "## From a Las Vegas meetup to the DEFCON villages",
        "GitCafe introduced GitVault at a developer meetup in Las Vegas, walking a room of engineers through the threat model and the key-management flow. The team then took the same demonstration to the SKINOX Cyber Security Conference, and ran hands-on sessions across several of the DEFCON villages — the community-run areas where attendees pull apart new tooling in the open rather than take a vendor's word for it.",
        "That order matters. Encryption schemes earn trust by surviving scrutiny, not by press release, and putting GitVault in front of village audiences invited exactly the adversarial testing a repository-security claim should face.",
        "## What to check before you rely on it",
        "End-to-end encryption moves the trust boundary onto your own key handling — which is a real improvement, but only if the keys are managed well. If you are evaluating GitVault, or any tool that promises the host can't read your code, work through the basics:",
        "- Confirm where keys are generated and stored, and that the server never receives them.\n- Ask how key recovery and team key-rotation work — a lost key with no recovery path is its own outage.\n- Check that the client verifies object integrity, so tampering fails loudly instead of merging quietly.\n- Treat any claim of \"unbreakable\" or \"zero-knowledge\" as a prompt to read the design, not a reason to stop reading.",
        "GitVault's arrival is a good sign: hosted-code security is finally being treated as a place where the host itself belongs outside the trust boundary. As always on this desk — verify the design, not the slogan.",
      ]),
      tags: ["security", "encryption", "git", "gitvault", "gitcafe", "defcon"],
    },
  });

  console.log(`Seeding scam database… (${authentic.scams.length})`);
  for (const s of authentic.scams) {
    await prisma.scamEntry.create({
      data: {
        slug: s.slug,
        name: s.name,
        type: s.type,
        chains: s.chains,
        severity: s.severity,
        status: s.status,
        // Community-engagement counts are earned on-site, not fabricated. These entries
        // are seeded from primary public records; their authority is the official action.
        verifiedCount: 0,
        reportCount: 0,
        summary: s.summary,
        amountAtRiskUsd: BigInt(Math.round(s.lossUsd)),
        addresses: REAL_ADDRESSES[s.slug] ?? [],
        // firstSeen = January of the documented first-seen year.
        firstSeen: new Date(Date.UTC(s.firstSeenYear, 0, 1)),
        details: s.officialAction
          ? `${s.details}\n\n**Official action:** ${s.officialAction}`
          : s.details,
      },
    });
  }

  console.log("Seeding reports, forum, store, crypto, community…");
  await prisma.scamReport.create({
    data: { scamName: "Giga Staking Pool", category: "ponzi", chain: "evm", description: "Guaranteed 3%/day staking; withdrawals now failing.", status: "triaging", reporterEmail: "tip@example.com", walletAddresses: ["PLACEHOLDER-reported-address"], submittedById: member1.id, assignedToId: mara.id },
  });
  await prisma.scamReport.create({
    data: { scamName: "Fake Trezor Support", category: "impersonation", chain: "bitcoin", description: "Google-ad 'support' line asking for seed phrase.", status: "pending", submittedById: member2.id },
  });

  // Forum
  const fcats = [
    { slug: "scam-alerts", name: "Scam Alerts", description: "Fresh sightings and warnings.", order: 1 },
    { slug: "help-i-was-scammed", name: "Help — I Was Scammed", description: "Support and next steps for victims.", order: 2 },
    { slug: "investigations", name: "Investigations", description: "Collaborative on-chain sleuthing.", order: 3 },
    { slug: "wallet-security", name: "Wallet Security", description: "Hygiene, hardware, and best practices.", order: 4 },
  ];
  const catRecords: Record<string, string> = {};
  for (const c of fcats) {
    const r = await prisma.forumCategory.create({ data: c });
    catRecords[c.slug] = r.id;
  }
  const t1 = await prisma.forumThread.create({
    data: { slug: slug("New drainer signature spotted on Base"), title: "New drainer signature spotted on Base", body: "Saw a new approval prompt pattern draining tokens on Base. Signature below — revoke if you interacted with the airdrop site.", categoryId: catRecords["scam-alerts"], authorId: member1.id, upvotes: 0, score: 0, tags: ["base", "drainer"] },
  });
  await prisma.forumComment.create({ data: { threadId: t1.id, authorId: contributor.id, body: "Confirmed. Clustered with three wallets from a known drainer set. Adding to the dossier.", upvotes: 0, score: 0 } });
  await prisma.forumComment.create({ data: { threadId: t1.id, authorId: member2.id, body: "Thank you — just revoked. This community is a lifesaver.", upvotes: 0, score: 0 } });
  await prisma.forumThread.create({
    data: { slug: slug("Lost 4 BTC to a recovery agent - what now"), title: "Lost 4 BTC to a 'recovery agent' — what now?", body: "After the first scam I paid a 'recovery agent' who then vanished. Documenting everything here. What are my realistic options?", categoryId: catRecords["help-i-was-scammed"], authorId: member2.id, upvotes: 0, score: 0, tags: ["recovery", "support"] },
  });

  // Store — nine-product catalog (crypto checkout only). Each product ships with a
  // branded studio product image generated as an inline SVG (public/store/<slug>.svg),
  // so every card clearly depicts its item and always renders.
  const products = [
    { name: "NOT YOUR KEYS Tee", description: "Heavyweight cotton. The full sentence on the back: not your coins.", priceUsd: 3200, category: "apparel", badge: "BESTSELLER", label: "[ product: black tee, orange block print ]" },
    { name: "VERIFY EVERYTHING Hoodie", description: "The moderator uniform. Embroidered wordmark, kangaroo pocket for your hardware wallet.", priceUsd: 6800, category: "apparel", label: "[ product: dark hoodie ]" },
    { name: "SEED PHRASE Steel Plate", description: "410 stainless, letter punches included. Your 24 words, fireproof. Not a toy.", priceUsd: 4500, category: "gear", label: "[ product: steel backup plate + punch set ]" },
    { name: "GitCafe 2025 Coffee Mug", description: "Faceted charcoal ceramic with a walnut D-handle and the pixel GitCafe mark. A 2025 limited run — hand-autographed by Jay T.", priceUsd: 4200, category: "desk", badge: "AUTOGRAPHED", img: "/store/gitcafe-2025-coffee-mug.jpg", label: "[ product: GitCafe mug, autographed by Jay T. ]" },
    { name: "RED FLAGS Field Notebook", description: "48 pages. Checklist per page: domain age, custody, yield math, exit path.", priceUsd: 1400, category: "desk", label: "[ product: field notebook ]" },
    { name: "WATCHMAN Cap", description: "Unstructured, orange stitch. For duty hours, which are all hours.", priceUsd: 2800, category: "apparel", label: "[ product: black cap, orange stitch ]" },
    { name: "THREAT BOARD Poster", description: "A2 risograph print of the ten scam archetypes. Frame not included; vigilance is.", priceUsd: 1800, category: "desk", label: "[ product: threat-board poster ]" },
    { name: "COLD STORAGE Sticker Pack", description: "12 vinyl stickers. Laptop-grade adhesive, scam-grade skepticism.", priceUsd: 900, category: "gear", label: "[ product: sticker pack ]" },
    { name: "Covert Seed Storage Book", description: "A hardcover decoy book with a precision-milled cavity for your steel seed plate or hardware wallet — hides your backup in plain sight on any shelf. By Keepcrypt.com.", priceUsd: 3400, category: "gear", badge: "KEEPCRYPT", label: "[ product: covert seed-storage book by Keepcrypt.com ]" },
    { name: "BTC SCAM Gift Card", description: "Crypto-only store credit, emailed as a redeem code. The safest gift in crypto.", priceUsd: 2500, category: "gift", label: "[ product: gift card ]" },
  ] as const;
  for (const p of products) {
    const imageUrl = "img" in p ? (p as { img?: string }).img! : `/store/${slug(p.name)}.svg`;
    await prisma.product.create({ data: { slug: slug(p.name), name: p.name, description: p.description, priceUsd: p.priceUsd, category: p.category, badge: "badge" in p ? (p as { badge?: string }).badge : undefined, imageUrl, imageLabels: [p.label] } });
  }

  // Crypto wallets: published addresses from prisma/wallets.json; any method without
  // one keeps a PLACEHOLDER and is shown on the site as "address pending".
  const published = (
    JSON.parse(readFileSync(join(__dirname, "wallets.json"), "utf8")) as {
      wallets: { method: string; network: string; address: string }[];
    }
  ).wallets;
  let order = 0;
  for (const m of CRYPTO_METHODS) {
    const w = published.find((x) => x.method === m.method);
    await prisma.cryptoWallet.create({
      data: {
        method: m.method,
        label: m.label,
        network: w?.network ?? m.network,
        address: w?.address ?? `PLACEHOLDER-${m.method}-ADDRESS-REPLACE-ME`,
        order: order++,
      },
    });
  }

  // Donations: none seeded — the ledger starts honest and fills with real pledges.

  // Consultation
  const cReq = await prisma.consultationRequest.create({
    data: { name: "Worried Investor", email: "help@example.com", topic: "victim-support", urgency: "high", message: "I think I sent funds to a fake exchange yesterday. What can I do in the first 24 hours?", status: "new", amountUsd: BigInt(12000) },
  });
  await prisma.consultationMessage.create({ data: { requestId: cReq.id, authorId: manager.id, fromStaff: true, body: "Thanks for reaching out. First: stop all contact with them, screenshot everything, and file at /report. A volunteer will follow up within 24h." } });

  // Sting ops, gatherings, art, media — v4 content
  await prisma.stingOperation.create({ data: { slug: "operation-cold-wallet", title: "Operation Cold Wallet", status: "active", summary: "Standing volunteer program documenting fake-recovery agents — their scripts, fee funnels and wallet flows.", body: "Volunteers engage 'recovery agents' who approach scam victims, and document the scripts, upfront-fee demands and wallet flows they use. The FBI's IC3 has repeatedly warned that fund-recovery fraud re-victimizes people who have already lost money. Documented evidence feeds the Scam Database." } });

  const day = 1000 * 60 * 60 * 24;
  const gatherings = [
    { slug: "spotting-drainers-101", title: "Spotting drainers 101 — live workshop", description: "Hands-on session: reading signing prompts, spotting approval swaps, revoking allowances.", location: "Online · 19:00 UTC", isVirtual: true, days: 1 },
    { slug: "btcscam-meetup-verification-night", title: "BTCSCAM meetup: verification night", description: "In-person verification sprint — bring dossiers, leave with confirmations.", location: "Berlin · c-base", isVirtual: false, days: 12 },
    { slug: "ask-a-forensic-analyst-ama", title: "Ask a forensic analyst — open AMA", description: "On-chain tracing questions answered live by the watchdesk's analysts.", location: "Online · 17:00 UTC", isVirtual: true, days: 25 },
    { slug: "scam-ctf-48h", title: "Scam CTF — 48h defense exercise", description: "Teams of four defend a simulated victim through a weekend of live social-engineering.", location: "Online · teams of 4", isVirtual: true, days: 46 },
  ];
  for (const g of gatherings) {
    await prisma.gathering.create({ data: { slug: g.slug, title: g.title, description: g.description, location: g.location, isVirtual: g.isVirtual, startsAt: new Date(Date.now() + day * g.days) } });
  }

  // Scam Art — v4 gallery: community pieces presented via public-domain paintings
  const artPieces = [
    { t: "Rug Pull No. 5", a: "@satoshiglass", m: "RISOGRAPH · EDITION OF 50", img: painting("Pieter_Bruegel_the_Elder_-_The_Fall_of_the_Rebel_Angels_-_Google_Art_Project.jpg"), d: "After Bruegel's falling angels — a token chart mid-collapse, holders tumbling out of the frame." },
    { t: "Seed Phrase (Redacted)", a: "Anna K.", m: "OIL ON STEEL PLATE", img: painting("Van_Eyck_-_Arnolfini_Portrait.jpg"), d: "Twelve words she never wrote down. A portrait of the only secret worth keeping." },
    { t: "1000x — A Study in Greed", a: "@blockprintbob", m: "WOODCUT", img: painting("Quentin_Massys_001.jpg"), d: "Massys' money changer, re-cut: the scales weigh a promise against a private key." },
    { t: "Cold Storage", a: "M. Iwata", m: "SILVER GELATIN PRINT", img: painting("Caspar_David_Friedrich_-_Wanderer_above_the_sea_of_fog.jpg"), d: "Alone above the fog with nothing but a steel plate of entropy. Self-custody as landscape." },
    { t: "The Mempool Dreams", a: "@txfeepoet", m: "GENERATIVE · NFT", img: painting("The_Garden_of_earthly_delights.jpg"), d: "Bosch's garden as an unconfirmed-transaction queue: every pleasure pending, every fee a sin." },
    { t: "Exit Scam Sunset", a: "watchmen collective", m: "SCREEN PRINT · NFT TWIN", img: painting("Claude_Monet,_Impression,_soleil_levant.jpg"), d: "An impressionist sunrise over a dead exchange — the founders sailed at dawn." },
  ];
  for (const ap of artPieces) {
    await prisma.scamArt.create({ data: { slug: slug(ap.t), title: ap.t, artist: ap.a, imageLabel: ap.m, imageUrl: ap.img, description: ap.d } });
  }

  // ScamCast — site-produced show; episode themes track our real coverage
  const casts = [
    { slug: "ep-012-anatomy-of-the-bybit-heist", title: "EP 012 — Anatomy of the Bybit heist", duration: "48 MIN", description: "with Lena Vogt", daysAgo: 3 },
    { slug: "ep-011-the-recovery-scam-funnel", title: "EP 011 — The recovery-scam funnel, mapped", duration: "61 MIN", description: "with Mara Okafor", daysAgo: 10 },
    { slug: "ep-010-reading-the-ofac-list", title: "EP 010 — Reading the OFAC list like a watchman", duration: "44 MIN", description: "with HexDiver", daysAgo: 17 },
    { slug: "ep-009-pig-butchering-industry", title: "EP 009 — Pig-butchering: the industry behind the DM", duration: "57 MIN", description: "with Mara Okafor", daysAgo: 24 },
  ];
  for (const c of casts) {
    await prisma.mediaItem.create({ data: { slug: c.slug, title: c.title, kind: "podcast", duration: c.duration, description: c.description, publishedAt: new Date(Date.now() - day * c.daysAgo) } });
  }

  console.log("Seeding news sources…");
  for (const s of DEFAULT_NEWS_SOURCES) {
    await prisma.newsSource.create({ data: { name: s.name, feedUrl: s.feedUrl, homepage: s.homepage } });
  }
  // The News Aggregator (staff area) pulls real headlines from these RSS sources and
  // creates attributed drafts for a human to rewrite before publishing.

  console.log("\n✔ Seed complete.");
  console.log("─────────────────────────────────────────────");
  if (authentic.figures) console.log("todays_number basis: " + authentic.figures.todaysNumberBasis);
  console.log(`Seeded ${authentic.scams.length} scam entries, ${authentic.articles.length + 1} articles, ${authentic.alerts.length} alerts.`);
  console.log("─────────────────────────────────────────────");
  console.log(
    "Dev accounts (password: " + DEV_PASSWORD + ")" +
      (process.env.ADMIN_PASSWORD ? " — admin uses ADMIN_PASSWORD from env" : ""),
  );
  console.log("  admin@btcscam.com        → Administrator");
  console.log("  mokafor@btcscam.com      → Editor (Chief Investigations)");
  console.log("  jmanager@btcscam.com     → Manager");
  console.log("  dpatel@btcscam.com       → Copywriter");
  console.log("  chainwatcher@btcscam.com → Member");
  console.log("─────────────────────────────────────────────");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
