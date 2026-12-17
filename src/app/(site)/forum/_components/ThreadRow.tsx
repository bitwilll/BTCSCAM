import Link from "next/link";
import { Tag } from "@/components/ui";
import { timeAgo, num } from "@/lib/format";
import { trustScore, trustTier, TRUST_TITLE } from "./trust";
import { ArrowUpIcon } from "./icons";

export type ThreadRowData = {
  id: string;
  slug: string;
  title: string;
  score: number;
  isPinned?: boolean;
  isLocked?: boolean;
  createdAt: Date | string;
  updatedAt?: Date | string;
  author?: { displayName: string; reputation?: number } | null;
  category?: { slug: string; name: string } | null;
  _count?: { comments: number };
};

export function ThreadRow({
  thread,
  showCategory = true,
}: {
  thread: ThreadRowData;
  showCategory?: boolean;
}) {
  const comments = thread._count?.comments ?? 0;
  const ts = trustScore(thread.author?.reputation);
  const hasLabels = thread.isPinned || thread.isLocked || (showCategory && thread.category);

  return (
    <article className="flex items-start gap-4 border-b border-rule py-5">
      {/* Vote count */}
      <div className="flex w-11 flex-none flex-col items-center gap-1 pt-1 text-meta">
        <ArrowUpIcon />
        <span className="text-[15px] font-semibold leading-none text-ink">{num(thread.score)}</span>
        <span className="sr-only">upvotes</span>
      </div>

      <div className="min-w-0 flex-1">
        {hasLabels && (
          <div className="mb-1.5 flex flex-wrap items-center gap-2.5">
            {thread.isPinned && <Tag tone="black">Pinned</Tag>}
            {thread.isLocked && <Tag tone="neutral">Locked</Tag>}
            {showCategory && thread.category && (
              <Link
                href={`/forum/${thread.category.slug}`}
                className="kicker text-accent hover:underline underline-offset-4"
              >
                {thread.category.name}
              </Link>
            )}
          </div>
        )}

        <Link
          href={`/forum/thread/${thread.slug}`}
          className="block font-display text-[19px] leading-[1.3] text-ink hover:underline underline-offset-4 decoration-1"
        >
          {thread.title}
        </Link>

        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-meta">
          <span className="font-semibold text-body-2">
            {thread.author ? thread.author.displayName : "[deleted]"}
          </span>
          {thread.author && (
            <span title={TRUST_TITLE}>
              TS {ts} · {trustTier(ts)}
            </span>
          )}
          <span>
            {comments} {comments === 1 ? "reply" : "replies"}
          </span>
          <span>Active {timeAgo(thread.updatedAt ?? thread.createdAt)}</span>
        </div>
      </div>
    </article>
  );
}
