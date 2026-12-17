import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { ButtonLink, EmptyState, FilterChip, PageHeader } from "@/components/ui";
import { num } from "@/lib/format";
import { ThreadRow } from "../_components/ThreadRow";
import { CategoryNav, HouseRules } from "../_components/ForumSidebar";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ sort?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category: slug } = await params;
  const category = await prisma.forumCategory.findUnique({ where: { slug } });
  if (!category) return { title: "Category not found · Forum" };
  return {
    title: `${category.name} · Forum`,
    description: category.description ?? `Community threads in ${category.name}.`,
  };
}

export default async function CategoryPage({ params, searchParams }: PageProps) {
  const { category: slug } = await params;
  const { sort: rawSort } = await searchParams;
  const sort = rawSort === "new" ? "new" : "hot";

  const category = await prisma.forumCategory.findUnique({ where: { slug } });
  if (!category) notFound();

  const [user, threads, categories] = await Promise.all([
    getSession(),
    prisma.forumThread.findMany({
      where: { categoryId: category.id },
      orderBy:
        sort === "new"
          ? [{ isPinned: "desc" }, { createdAt: "desc" }]
          : [{ isPinned: "desc" }, { score: "desc" }],
      include: {
        author: true,
        category: true,
        _count: { select: { comments: true } },
      },
    }),
    prisma.forumCategory.findMany({
      orderBy: { order: "asc" },
      include: { _count: { select: { threads: true } } },
    }),
  ]);

  const newHref = user ? "/forum/new" : "/login?next=/forum/new";

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        crumbs={[{ label: "Forum", href: "/forum" }, { label: category.name }]}
        kicker="Community"
        title={category.name}
        lede={category.description ?? undefined}
        aside={
          <ButtonLink href={newHref} variant="primary">
            New thread
          </ButtonLink>
        }
      />

      <div className="grid items-start gap-x-10 gap-y-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <CategoryNav
          categories={categories}
          activeId={category.id}
          className="lg:col-start-1 lg:row-start-1"
        />

        <div className="min-w-0 lg:col-start-2 lg:row-start-1 lg:row-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink pb-3">
            <span className="text-[14px] text-meta">
              {num(threads.length)} {threads.length === 1 ? "thread" : "threads"}
            </span>
            <div className="flex items-center gap-2">
              <FilterChip href={`/forum/${category.slug}?sort=hot`} label="Hot" active={sort === "hot"} />
              <FilterChip href={`/forum/${category.slug}?sort=new`} label="New" active={sort === "new"} />
            </div>
          </div>

          {threads.length ? (
            threads.map((t) => <ThreadRow key={t.id} thread={t} showCategory={false} />)
          ) : (
            <div className="mt-5">
              <EmptyState
                title="No threads here yet"
                hint="This category is quiet. Start the conversation."
                action={
                  <ButtonLink href={newHref} variant="ghost" size="sm">
                    New thread
                  </ButtonLink>
                }
              />
            </div>
          )}
        </div>

        <HouseRules className="lg:col-start-1 lg:row-start-2" />
      </div>
    </div>
  );
}
