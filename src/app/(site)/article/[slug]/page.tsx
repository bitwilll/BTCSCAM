import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import {
  Avatar,
  Breadcrumbs,
  MediaPlaceholder,
  SectionHeader,
  SeverityTag,
  StatBlock,
} from "@/components/ui";
import { ArticleCard, categoryMeta } from "@/components/content/cards";
import { SaveButton } from "@/components/content/SaveButton";
import { TldrPanel } from "@/components/content/TldrPanel";
import { parseTldr } from "@/lib/tldr";
import { NewsletterSignup } from "@/components/content/NewsletterSignup";
import { inlineMd } from "@/components/content/inline-md";
import { CopyLinkButton } from "./_components/CopyLinkButton";
import { byline, compactUsd, num } from "@/lib/format";
import { can } from "@/lib/rbac";
import { PRIVILEGES, SITE } from "@/lib/constants";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

// Published and archived stories are public. Anything else (draft, in review) is
// only for signed-in staff; everyone else gets the not-found page.
const PUBLIC_STATUSES = ["published", "archived"];

function isStaffUser(user: Awaited<ReturnType<typeof getSession>>) {
  return !!user && (can(user, PRIVILEGES.STAFF_ACCESS) || can(user, PRIVILEGES.ADMIN_ACCESS));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const article = await prisma.article.findUnique({
    where: { slug },
    select: { title: true, dek: true, status: true },
  });
  if (!article) return { title: "Article not found" };
  // Do not leak the headline of an unpublished story through the page title.
  if (!PUBLIC_STATUSES.includes(article.status) && !isStaffUser(await getSession())) {
    return { title: "Article not found" };
  }
  return {
    title: article.title,
    description: article.dek ?? SITE.tagline,
  };
}

// ── v4 body parser ────────────────────────────────────────────────────────
// "## "  → Fraunces h2 · "### " or a lone "**Title**" line (+ following "- " lines)
// → orange-top checklist card · "> " → blockquote · bare "- " lines → prose-bs ul ·
// "![alt](/path)" (+ optional caption line) → figure · else p.
// Inline: **bold** and [label](url) links.
type Block =
  | { kind: "figure"; src: string; alt: string; caption: string }
  | { kind: "p"; text: string }
  | { kind: "h2"; text: string }
  | { kind: "quote"; text: string }
  | { kind: "checklist"; title: string; items: string[] }
  | { kind: "list"; items: string[] };

function parseBody(body: string): Block[] {
  const raw = body
    .split(/\n\n+/)
    .map((b) => b.trim())
    .filter(Boolean);
  const blocks: Block[] = [];

  for (let i = 0; i < raw.length; i++) {
    const block = raw[i];
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    const img = lines[0]?.match(/^!\[([^\]]*)\]\(((?:\/|https:\/\/)[^)\s]+)\)$/);
    if (img) {
      blocks.push({ kind: "figure", alt: img[1], src: img[2], caption: lines.slice(1).join(" ") });
      continue;
    }
    const boldTitle = lines[0]?.match(/^\*\*([^*]+)\*\*:?$/);
    if (boldTitle && lines.length > 1 && lines.slice(1).every((l) => l.startsWith("- "))) {
      blocks.push({
        kind: "checklist",
        title: boldTitle[1].trim(),
        items: lines.slice(1).map((l) => l.slice(2).trim()),
      });
      continue;
    }
    if (block.startsWith("### ")) {
      const title = lines[0].slice(4).trim();
      let items = lines
        .slice(1)
        .filter((l) => l.startsWith("- "))
        .map((l) => l.slice(2).trim());
      if (items.length === 0 && i + 1 < raw.length) {
        const next = raw[i + 1]
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean);
        if (next.length > 0 && next.every((l) => l.startsWith("- "))) {
          items = next.map((l) => l.slice(2).trim());
          i++;
        }
      }
      blocks.push({ kind: "checklist", title, items });
      continue;
    }
    if (block.startsWith("## ")) {
      blocks.push({ kind: "h2", text: block.slice(3).trim() });
      continue;
    }
    if (block.startsWith("> ")) {
      blocks.push({ kind: "quote", text: lines.map((l) => l.replace(/^>\s?/, "")).join(" ") });
      continue;
    }
    if (lines.length > 0 && lines.every((l) => l.startsWith("- "))) {
      blocks.push({ kind: "list", items: lines.map((l) => l.slice(2).trim()) });
      continue;
    }
    blocks.push({ kind: "p", text: block });
  }
  return blocks;
}

/** Inline **bold** and [label](url) links inside a run of body text. */
const inline = inlineMd;

function renderBlocks(blocks: Block[]) {
  return blocks.map((b, i) => {
    switch (b.kind) {
      case "h2":
        return <h2 key={i}>{inline(b.text)}</h2>;
      case "quote":
        return <blockquote key={i}>“{b.text}”</blockquote>;
      case "figure": {
        // Explainer diagrams come as four files: name.svg, a portrait twin for phones
        // (name-m.svg) and a dark-theme twin of each (name-dark.svg, name-m-dark.svg,
        // built by scripts/darken-explainers.mjs). <picture> can pick by screen width
        // but not by our theme switch, so both themes are in the markup and CSS shows
        // one. (Browsers still fetch the hidden one; the files are a few KB each.)
        const explainer = b.src.startsWith("/explainers/") && b.src.endsWith(".svg");
        const variant = (phone: boolean, dark: boolean) =>
          b.src.replace(/\.svg$/, `${phone ? "-m" : ""}${dark ? "-dark" : ""}.svg`);
        const picture = (dark: boolean, className?: string) => (
          <picture className={className}>
            {explainer && <source media="(max-width: 640px)" srcSet={variant(true, dark)} />}
            <img
              src={explainer ? variant(false, dark) : b.src}
              alt={b.alt}
              loading="lazy"
              className="block w-full h-auto border border-rule bg-paper"
            />
          </picture>
        );
        return (
          <figure key={i} style={{ marginTop: 36 }}>
            {explainer ? (
              <>
                {picture(false, "dark:hidden")}
                {picture(true, "hidden dark:block")}
              </>
            ) : (
              picture(false)
            )}
            {b.caption && (
              <figcaption className="mt-2.5 text-[13px] leading-[1.5] text-meta">
                {inline(b.caption)}
              </figcaption>
            )}
          </figure>
        );
      }
      case "list":
        return (
          <ul key={i}>
            {b.items.map((it, j) => (
              <li key={j}>
                <span>{inline(it)}</span>
              </li>
            ))}
          </ul>
        );
      case "checklist":
        return (
          <div
            key={i}
            className="border border-rule border-t-[3px] border-t-brand bg-card text-ink px-6 py-6 sm:px-7"
            style={{ marginTop: 34 }}
          >
            <div className="kicker text-meta">{b.title}</div>
            <div className="flex flex-col gap-3 mt-4">
              {b.items.map((it, j) => (
                <div key={j} className="flex gap-3 text-[16px] leading-[1.5]">
                  <span className="flex-none w-1.5 h-1.5 bg-brand mt-2" aria-hidden="true" />
                  <span>{inline(it)}</span>
                </div>
              ))}
            </div>
          </div>
        );
      default:
        return <p key={i}>{inline(b.text)}</p>;
    }
  });
}

export default async function ArticlePage({ params }: { params: Params }) {
  const { slug } = await params;
  const user = await getSession();

  const article = await prisma.article.findUnique({
    where: { slug },
    include: { author: true },
  });

  // A post staff have hidden is off the site: only staff can still open it.
  if (!article || (article.status === "hidden" && !user?.privileges.includes("staff.access"))) notFound();

  const isPublic = PUBLIC_STATUSES.includes(article.status);
  if (!isPublic && !isStaffUser(user)) notFound();
  const isArchived = article.status === "archived";

  const [related, suggestedRaw, savedRows, dbAgg, dbCount] = await Promise.all([
    prisma.article.findMany({
      where: {
        status: "published",
        category: article.category,
        id: { not: article.id },
      },
      orderBy: { publishedAt: "desc" },
      take: 3,
      include: { author: true },
    }),
    prisma.article.findMany({
      where: { status: "published", id: { not: article.id } },
      orderBy: { viewCount: "desc" },
      take: 6,
      include: { author: true },
    }),
    user
      ? prisma.savedArticle.findMany({ where: { userId: user.id }, select: { articleId: true } })
      : Promise.resolve([]),
    prisma.scamEntry.aggregate({ _sum: { amountAtRiskUsd: true } }),
    prisma.scamEntry.count(),
  ]);

  const savedSet = new Set(savedRows.map((r) => r.articleId));
  const relatedIds = new Set(related.map((r) => r.id));
  const suggested = suggestedRaw.filter((a) => !relatedIds.has(a.id)).slice(0, 3);
  const lossTotal = compactUsd(Number(dbAgg._sum.amountAtRiskUsd ?? 0));
  const meta = categoryMeta(article.category);
  const kickerLabel = article.kicker || meta.label;
  const blocks = parseBody(article.body);
  const tldr = parseTldr(article.tldr);
  const authorName = article.author?.displayName ?? "The Watchdesk";

  const coverCredit = article.coverImageUrl
    ? (article.coverLabel || "").toLowerCase().includes("painting")
      ? "Painting: Renaissance archive"
      : (article.coverLabel || "").replace(/^\[\s*|\s*\]$/g, "").trim() || "Cover"
    : null;
  const source = article.sourceName ? (
    <>
      Source:{" "}
      {article.sourceUrl ? (
        <a href={article.sourceUrl} target="_blank" rel="noopener noreferrer" className="link">
          {article.sourceName}
        </a>
      ) : (
        article.sourceName
      )}
    </>
  ) : null;

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <Breadcrumbs
        className="mb-8"
        items={[
          { label: "Front page", href: "/" },
          isArchived ? { label: "Archive", href: "/archive" } : { label: "Latest News", href: "/news" },
          { label: meta.label },
        ]}
      />

      <div className="grid gap-x-14 gap-y-14 lg:grid-cols-[minmax(0,760px)_minmax(0,1fr)]">
        {/* ── Reading column ── */}
        <article className="min-w-0">
          {!isPublic && (
            <p className="mb-6 border border-rule bg-surface-dim px-4 py-3 text-[14px] leading-[1.5] text-body-2">
              This story is not published ({article.status}). Only staff can see this page.
            </p>
          )}
          {isArchived && (
            <p className="mb-6 border border-rule bg-surface-dim px-4 py-3 text-[14px] leading-[1.5] text-body-2">
              This story is in{" "}
              <Link href="/archive" className="link">
                the archive
              </Link>
              . Details may have changed since it was published.
            </p>
          )}

          <div className="flex items-center gap-2.5 flex-wrap">
            <SeverityTag severity={article.severity} />
            <span className="kicker text-accent">{kickerLabel}</span>
          </div>

          <h1
            className="mt-3.5 font-display text-ink"
            style={{ fontSize: "clamp(32px,4.4vw,50px)", lineHeight: 1.1, textWrap: "balance" }}
          >
            {article.title}
          </h1>

          {article.dek && (
            <p
              className="mt-5 text-[19px] leading-[1.6] text-body-2"
              style={{ textWrap: "pretty" }}
            >
              {article.dek}
            </p>
          )}

          {tldr && <TldrPanel tldr={tldr} minutes={article.readMinutes} />}

          {/* Byline row between hairlines */}
          <div className="mt-7 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-y border-rule py-4">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={authorName} size={40} />
              <div className="min-w-0">
                <div className="text-[15px] font-semibold text-ink">{authorName}</div>
                <div className="mt-0.5 text-[13px] text-meta">
                  {article.author?.title ? `${article.author.title} · ` : ""}
                  {article.publishedAt ? `${byline(article.publishedAt)} · ` : ""}
                  {article.readMinutes} min read
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <SaveButton articleId={article.id} initialSaved={savedSet.has(article.id)} />
              <CopyLinkButton />
            </div>
          </div>

          {/* Cover image and credit */}
          {article.coverImageUrl ? (
            <figure className="mt-8">
              <MediaPlaceholder
                src={article.coverImageUrl}
                label={article.coverLabel || meta.label}
                ratio="16/9"
              />
              <figcaption className="mt-2.5 text-[13px] text-meta">
                {coverCredit}
                {source && " · "}
                {source}
              </figcaption>
            </figure>
          ) : (
            source && <p className="mt-6 text-[13px] text-meta">{source}</p>
          )}

          <div className="prose-bs mt-8">{renderBlocks(blocks)}</div>

          {/* Newsletter strip */}
          <div className="mt-12 grid gap-x-8 gap-y-4 border border-rule bg-surface-dim p-6 md:grid-cols-2 md:items-center">
            <div className="min-w-0">
              <div className="kicker text-accent">The Rug Report</div>
              <div className="mt-1.5 font-display text-[20px] leading-[1.3] text-ink">
                Every scam that mattered this week, each Sunday.
              </div>
            </div>
            <div className="min-w-0">
              <NewsletterSignup list="rug-report" variant="light" cta="Subscribe" />
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-t border-rule pt-5">
            <p className="text-[13px] text-meta">{SITE.disclaimer}</p>
            <Link
              href="/archive"
              className="text-[14px] font-semibold text-accent hover:underline underline-offset-4"
            >
              Browse the archive →
            </Link>
          </div>
        </article>

        {/* ── Right rail: read next and a database figure ── */}
        <aside className="min-w-0">
          <div className="lg:sticky lg:top-24">
            <SectionHeader title="Read next" className="!mb-0" />
            {related.length > 0 ? (
              related.map((a) => (
                <Link
                  key={a.id}
                  href={`/article/${a.slug}`}
                  className="group block border-b border-rule py-4 hover:no-underline"
                >
                  <div className="kicker text-accent">
                    {a.kicker || categoryMeta(a.category).label}
                  </div>
                  <span className="mt-1.5 block font-display text-[18px] leading-[1.3] text-ink group-hover:underline underline-offset-4 decoration-1">
                    {a.title}
                  </span>
                  <div className="mt-1.5 text-[13px] text-meta">{a.readMinutes} min read</div>
                </Link>
              ))
            ) : (
              <p className="border-b border-rule py-4 text-[14px] text-meta">
                Nothing else filed under {meta.label} yet.
              </p>
            )}

            <div className="mt-10">
              <StatBlock
                label="From the database"
                value={lossTotal}
                sub={`currently at risk across ${num(dbCount)} tracked scams`}
              />
              <div className="mt-3">
                <Link
                  href="/database"
                  className="text-[14px] font-semibold text-accent hover:underline underline-offset-4"
                >
                  Check the database →
                </Link>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* ── More to read ── */}
      {suggested.length > 0 && (
        <section className="mt-16">
          <SectionHeader title="More to read" action={{ label: "Front page", href: "/" }} />
          <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {suggested.map((s) => (
              <ArticleCard key={s.id} article={s} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
