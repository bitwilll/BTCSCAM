import Link from "next/link";
import { num } from "@/lib/format";

type CategoryWithCount = {
  id: string;
  slug: string;
  name: string;
  _count: { threads: number };
};

const RULES = [
  "Evidence first. Screenshots, txids, domains.",
  "Label speculation as speculation.",
  "No shaming victims. Ever.",
];

/**
 * The category list. A quiet sidebar on wide screens (the active one carries a 2px ink
 * edge), a wrapping row of outlined links on narrow ones.
 */
export function CategoryNav({
  categories,
  activeId,
  className = "",
}: {
  categories: CategoryWithCount[];
  /** Omit on the forum front page: "All threads" is then the active item. */
  activeId?: string;
  className?: string;
}) {
  const total = categories.reduce((n, c) => n + c._count.threads, 0);
  const items = [
    { key: "all", href: "/forum", name: "All threads", count: total, active: !activeId },
    ...categories.map((c) => ({
      key: c.id,
      href: `/forum/${c.slug}`,
      name: c.name,
      count: c._count.threads,
      active: c.id === activeId,
    })),
  ];

  return (
    <nav aria-label="Forum categories" className={className}>
      <div className="kicker text-meta mb-3">Categories</div>
      <ul className="flex flex-wrap gap-2 lg:block lg:border-l lg:border-rule">
        {items.map((item) => (
          <li key={item.key}>
            <Link
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`flex items-baseline justify-between gap-3 border px-3 py-1.5 text-[15px] hover:no-underline lg:-ml-px lg:border-0 lg:border-l-2 lg:py-2 lg:pl-4 lg:pr-0 ${
                item.active
                  ? "border-ink font-semibold text-ink"
                  : "border-rule bg-card text-body-2 hover:border-ink hover:text-ink lg:border-transparent lg:bg-transparent lg:hover:border-line-strong"
              }`}
            >
              <span>{item.name}</span>
              <span className="text-[13px] font-normal text-faint">{num(item.count)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function HouseRules({ className = "" }: { className?: string }) {
  return (
    <div className={`border border-rule bg-card p-5 ${className}`}>
      <div className="kicker text-meta">House rules</div>
      <ol className="mt-3 flex flex-col gap-2.5">
        {RULES.map((rule, i) => (
          <li key={rule} className="flex gap-3 text-[15px] leading-[1.5] text-body-2">
            <span className="flex-none font-semibold text-ink">{i + 1}.</span>
            <span>{rule}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
