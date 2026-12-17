import Link from "next/link";
import { Kicker, MediaPlaceholder, SeverityTag } from "@/components/ui";
import { SaveButton } from "./SaveButton";
import { byline as fmtByline, num } from "@/lib/format";

export const CATEGORY_META: Record<string, { label: string; color: "ink" | "accent" | "red" | "green" | "muted" }> = {
  news: { label: "News", color: "accent" },
  "threat-intel": { label: "Threat Intel", color: "accent" },
  "field-guide": { label: "Field Guide", color: "accent" },
  data: { label: "Data", color: "accent" },
  "community-win": { label: "Community Win", color: "green" },
  "exchange-watch": { label: "Exchange Watch", color: "accent" },
  investigation: { label: "Investigation", color: "accent" },
  magazine: { label: "Magazine", color: "accent" },
  scamcast: { label: "ScamCast", color: "accent" },
  "rug-report": { label: "The Rug Report", color: "red" },
};

export function categoryMeta(cat: string) {
  return CATEGORY_META[cat] ?? { label: cat.replace(/-/g, " "), color: "accent" as const };
}

export type ArticleLike = {
  id: string;
  slug: string;
  title: string;
  dek?: string | null;
  kicker?: string | null;
  category: string;
  coverLabel?: string | null;
  coverImageUrl?: string | null;
  readMinutes: number;
  severity?: string;
  author?: { displayName: string } | null;
  publishedAt?: Date | string | null;
};

function Meta({ article }: { article: ArticleLike }) {
  const parts = [
    article.author ? `By ${article.author.displayName}` : null,
    article.publishedAt ? fmtByline(article.publishedAt) : null,
    `${article.readMinutes} min read`,
  ].filter(Boolean);
  return <div className="mt-2.5 text-[13px] text-meta">{parts.join(" · ")}</div>;
}

function Labels({ article }: { article: ArticleLike }) {
  const meta = categoryMeta(article.category);
  return (
    <div className="flex gap-2.5 items-center flex-wrap">
      <Kicker color={meta.color}>{article.kicker || meta.label}</Kicker>
      {article.severity && article.severity !== "none" && <SeverityTag severity={article.severity} />}
    </div>
  );
}

// List row: label, serif title, standfirst, meta; thumbnail on the right.
export function ArticleRow({
  article,
  showDek = true,
}: {
  article: ArticleLike;
  /** Unused; kept so old call sites compile. */
  caseNo?: string;
  showDek?: boolean;
}) {
  return (
    <Link
      href={`/article/${article.slug}`}
      className="flex flex-col-reverse gap-4 sm:flex-row sm:gap-6 sm:items-start py-6 border-b border-rule group hover:no-underline"
    >
      <div className="min-w-0 flex-1">
        <Labels article={article} />
        <span className="block mt-2 font-display text-[21px] sm:text-[23px] leading-[1.25] text-ink group-hover:underline underline-offset-4 decoration-1">
          {article.title}
        </span>
        {showDek && article.dek && (
          <p className="mt-2 text-[16px] leading-[1.55] text-body-2 max-w-[60ch] line-clamp-2">{article.dek}</p>
        )}
        <Meta article={article} />
      </div>
      <div className="flex-none w-full aspect-[16/9] sm:w-[200px] sm:aspect-[3/2] overflow-hidden bg-surface-alt dark:ring-1 dark:ring-white/10">
        {article.coverImageUrl && (
          <div
            className="zoom-img h-full w-full bg-cover bg-center"
            style={{ backgroundImage: `url(${article.coverImageUrl})` }}
            aria-hidden="true"
          />
        )}
      </div>
    </Link>
  );
}

// Card for grids: image on top, then the same label / title / meta stack.
export function ArticleCard({
  article,
  saved = false,
  showSave = false,
  compact = false,
  size = "md",
}: {
  article: ArticleLike;
  saved?: boolean;
  showSave?: boolean;
  compact?: boolean;
  size?: "md" | "lg";
}) {
  const meta = categoryMeta(article.category);
  return (
    <article className="group flex flex-col min-w-0">
      {!compact && (
        <Link href={`/article/${article.slug}`} className="block mb-4 overflow-hidden hover:no-underline" tabIndex={-1} aria-hidden="true">
          <MediaPlaceholder
            src={article.coverImageUrl}
            label={article.coverLabel || meta.label}
            ratio={size === "lg" ? "16/9" : "3/2"}
            className="zoom-img"
          />
        </Link>
      )}
      <Labels article={article} />
      <h3
        className={`mt-2 font-display text-ink ${
          size === "lg" ? "text-[28px] sm:text-[36px] lg:text-[42px] leading-[1.1]" : "text-[20px] leading-[1.28]"
        }`}
        style={{ textWrap: "balance" }}
      >
        <Link href={`/article/${article.slug}`} className="hover:no-underline group-hover:underline underline-offset-4 decoration-1">
          {article.title}
        </Link>
      </h3>
      {article.dek && (size === "lg" || !compact) && (
        <p
          className={`mt-2.5 text-body-2 ${
            size === "lg" ? "text-[17px] sm:text-[18px] leading-[1.55] max-w-[62ch]" : "text-[15px] leading-[1.55] line-clamp-3"
          }`}
        >
          {article.dek}
        </p>
      )}
      <div className="flex items-end justify-between gap-3">
        <Meta article={article} />
        {showSave && <SaveButton articleId={article.id} initialSaved={saved} />}
      </div>
    </article>
  );
}

// Ranked list item: numeral + title.
export function TopStoryItem({ article, rank }: { article: ArticleLike; rank?: number }) {
  return (
    <Link
      href={`/article/${article.slug}`}
      className="flex gap-4 items-baseline py-4 border-b border-rule group hover:no-underline"
    >
      {rank !== undefined && (
        <span className="flex-none w-6 font-display text-[26px] leading-none text-line-strong">{rank}</span>
      )}
      <span className="font-display text-[18px] leading-[1.35] text-ink min-w-0 group-hover:underline underline-offset-4 decoration-1">
        {article.title}
      </span>
    </Link>
  );
}

export type ScamLike = {
  slug: string;
  name: string;
  type: string;
  chains: unknown;
  verifiedCount: number;
  severity?: string;
};

export function ThreatBoardRow({ rank, scam }: { rank: number; scam: ScamLike }) {
  const chains = Array.isArray(scam.chains) ? scam.chains.join(", ") : "";
  return (
    <Link
      href={`/database/${scam.slug}`}
      className="flex items-center gap-4 py-3 border-b border-rule last:border-0 group hover:bg-surface-dim hover:no-underline"
    >
      <span className="font-display text-[24px] text-faint w-8 shrink-0">
        {String(rank).padStart(2, "0")}
      </span>
      <div className="flex-1 min-w-0">
        <div className="font-display text-[18px] text-ink truncate group-hover:underline underline-offset-4 decoration-1">
          {scam.name}
        </div>
        <div className="text-[14px] text-meta capitalize">
          {scam.type.replace(/-/g, " ")} {chains && `· ${chains}`}
        </div>
      </div>
      <span className="text-[13px] font-semibold text-accent shrink-0">
        {num(scam.verifiedCount)} verified
      </span>
    </Link>
  );
}
