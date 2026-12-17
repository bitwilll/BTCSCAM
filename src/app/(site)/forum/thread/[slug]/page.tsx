import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { PRIVILEGES } from "@/lib/constants";
import { Avatar, PageHeader, SectionHeader, Tag } from "@/components/ui";
import { timeAgo, toStrArray } from "@/lib/format";
import { trustScore, trustTier, TRUST_TITLE } from "../../_components/trust";
import { HouseRules } from "../../_components/ForumSidebar";
import { VoteButtons } from "./_components/VoteButtons";
import { CommentForm } from "./_components/CommentForm";
import { CommentReply } from "./_components/CommentReply";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const thread = await prisma.forumThread.findUnique({
    where: { slug },
    select: { title: true, body: true },
  });
  if (!thread) return { title: "Thread not found · Forum" };
  return {
    title: `${thread.title} · Forum`,
    description: thread.body.slice(0, 155),
  };
}

type CommentRecord = {
  id: string;
  body: string;
  score: number;
  isDeleted: boolean;
  parentId: string | null;
  createdAt: Date;
  author: { displayName: string; title: string | null; reputation: number } | null;
};

type CommentNode = CommentRecord & { children: CommentNode[] };

export default async function ThreadPage({ params }: PageProps) {
  const { slug } = await params;

  const thread = await prisma.forumThread.findUnique({
    where: { slug },
    include: { author: true, category: true },
  });
  if (!thread) notFound();

  const [user, comments] = await Promise.all([
    getSession(),
    prisma.forumComment.findMany({
      where: { threadId: thread.id },
      orderBy: { score: "desc" },
      include: { author: { select: { displayName: true, title: true, reputation: true } } },
    }),
  ]);

  // Current user's existing votes for this thread + its comments (for arrow state).
  const voteMap = new Map<string, 1 | -1>();
  if (user) {
    const ids = [thread.id, ...comments.map((c) => c.id)];
    const votes = await prisma.vote.findMany({
      where: { userId: user.id, targetId: { in: ids } },
      select: { targetType: true, targetId: true, value: true },
    });
    for (const v of votes) voteMap.set(`${v.targetType}:${v.targetId}`, v.value === 1 ? 1 : -1);
  }
  const voteFor = (type: "thread" | "comment", id: string): 1 | 0 | -1 =>
    voteMap.get(`${type}:${id}`) ?? 0;

  // Build the nested comment tree by parentId (comments already sorted by score).
  const nodeById = new Map<string, CommentNode>();
  for (const c of comments) nodeById.set(c.id, { ...c, children: [] });
  const roots: CommentNode[] = [];
  for (const c of comments) {
    const node = nodeById.get(c.id)!;
    const parent = c.parentId ? nodeById.get(c.parentId) : undefined;
    if (parent) parent.children.push(node);
    else roots.push(node);
  }

  const canComment = Boolean(user) && can(user, PRIVILEGES.FORUM_COMMENT) && !thread.isLocked;
  const poster = canComment && user ? { name: user.displayName, ts: trustScore(user.reputation) } : null;
  const tags = toStrArray(thread.tags);
  const bodyParagraphs = thread.body.split(/\n{2,}/).filter((p) => p.trim().length);
  const threadId = thread.id;
  const authorTs = trustScore(thread.author?.reputation);

  function renderNode(node: CommentNode, depth: number) {
    const ts = trustScore(node.author?.reputation);
    return (
      <div key={node.id}>
        <div className="flex gap-3.5 border-b border-rule py-5">
          <Avatar name={node.isDeleted ? "?" : node.author?.displayName ?? "?"} size={36} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <span className="text-[15px] font-semibold text-ink">
                {node.isDeleted ? "[removed]" : node.author?.displayName ?? "[deleted]"}
              </span>
              {!node.isDeleted && node.author && (
                <span className="text-[13px] text-meta" title={TRUST_TITLE}>
                  TS {ts} · {trustTier(ts)}
                </span>
              )}
              {!node.isDeleted && node.author?.title && (
                <span className="text-[13px] text-meta">{node.author.title}</span>
              )}
              <span className="text-[13px] text-meta">{timeAgo(node.createdAt)}</span>
            </div>
            <p
              className={`mt-2 max-w-[68ch] text-[16px] leading-[1.65] ${
                node.isDeleted ? "text-faint italic" : "text-ink"
              }`}
            >
              {node.isDeleted ? "This comment was removed." : node.body}
            </p>
            {!node.isDeleted && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <VoteButtons
                  targetType="comment"
                  targetId={node.id}
                  initialScore={node.score}
                  initialVote={voteFor("comment", node.id)}
                />
                {poster && (
                  <CommentReply
                    threadId={threadId}
                    parentId={node.id}
                    posterName={poster.name}
                    posterTs={poster.ts}
                  />
                )}
              </div>
            )}
          </div>
        </div>
        {/* Nested replies: hairline and indent, up to six levels. */}
        {node.children.length > 0 && (
          <div className={depth < 6 ? "ml-[18px] border-l border-rule pl-4 sm:pl-5" : ""}>
            {node.children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  }

  const replyCount = `${comments.length} ${comments.length === 1 ? "reply" : "replies"}`;
  const notice = "border border-rule bg-surface-dim px-4 py-3.5 text-[15px] text-body-2";

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        crumbs={[
          { label: "Forum", href: "/forum" },
          ...(thread.category
            ? [{ label: thread.category.name, href: `/forum/${thread.category.slug}` }]
            : []),
          { label: thread.title },
        ]}
        kicker={thread.category?.name}
        title={thread.title}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Avatar name={thread.author?.displayName ?? "?"} size={40} />
          <div className="min-w-0">
            <div className="text-[15px] font-semibold text-ink">
              {thread.author ? thread.author.displayName : "[deleted]"}
            </div>
            <div className="flex flex-wrap gap-x-2.5 text-[13px] text-meta">
              {thread.author && (
                <span title={TRUST_TITLE}>
                  TS {authorTs} · {trustTier(authorTs)}
                </span>
              )}
              {thread.author?.title && <span>{thread.author.title}</span>}
              <span>Active {timeAgo(thread.updatedAt)}</span>
            </div>
          </div>
          {(thread.isPinned || thread.isLocked) && (
            <div className="flex items-center gap-2 sm:ml-auto">
              {thread.isPinned && <Tag tone="black">Pinned</Tag>}
              {thread.isLocked && <Tag tone="neutral">Locked</Tag>}
            </div>
          )}
        </div>
      </PageHeader>

      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          {/* ── The post ── */}
          <div className="prose-bs">
            {bodyParagraphs.length ? (
              bodyParagraphs.map((p, i) => <p key={i}>{p}</p>)
            ) : (
              <p>{thread.body}</p>
            )}
          </div>

          {tags.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {tags.map((t) => (
                <Tag key={t} tone="paper">
                  #{t}
                </Tag>
              ))}
            </div>
          )}

          <div className="mt-6">
            <VoteButtons
              targetType="thread"
              targetId={thread.id}
              initialScore={thread.score}
              initialVote={voteFor("thread", thread.id)}
            />
          </div>

          {/* ── Replies ── */}
          <SectionHeader title={replyCount} className="mt-14 !mb-0" />
          {roots.length ? (
            <div>{roots.map((r) => renderNode(r, 0))}</div>
          ) : (
            <p className="py-6 text-[16px] text-meta">No replies yet. Start the discussion.</p>
          )}

          {/* ── Composer ── */}
          <div className="mt-8">
            {thread.isLocked ? (
              <div className={notice}>This thread is locked. New replies are disabled.</div>
            ) : user ? (
              canComment && poster ? (
                <CommentForm threadId={thread.id} posterName={poster.name} posterTs={poster.ts} />
              ) : (
                <div className={notice}>Your account can&apos;t reply on the forum.</div>
              )
            ) : (
              <div className={notice}>
                <Link href={`/login?next=/forum/thread/${thread.slug}`} className="link font-semibold">
                  Log in
                </Link>{" "}
                to join the thread.
              </div>
            )}
          </div>
        </div>

        <aside className="flex flex-col gap-6">
          <div className="border border-rule bg-card p-5">
            <div className="kicker text-meta">About this thread</div>
            <dl className="mt-3 flex flex-col gap-2.5 text-[14px]">
              <div className="flex justify-between gap-4">
                <dt className="text-meta">Started</dt>
                <dd className="text-ink">{timeAgo(thread.createdAt)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-meta">Last active</dt>
                <dd className="text-ink">{timeAgo(thread.updatedAt)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-meta">Replies</dt>
                <dd className="text-ink">{comments.length}</dd>
              </div>
              {thread.category && (
                <div className="flex justify-between gap-4">
                  <dt className="text-meta">Category</dt>
                  <dd className="min-w-0 text-right">
                    <Link
                      href={`/forum/${thread.category.slug}`}
                      className="font-semibold text-accent hover:underline underline-offset-4"
                    >
                      {thread.category.name}
                    </Link>
                  </dd>
                </div>
              )}
            </dl>
          </div>
          <HouseRules />
        </aside>
      </div>
    </div>
  );
}
