import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { EmptyState, ButtonLink, FilterChip, PageHeader } from "@/components/ui";
import { ProductCard, type TileVariant } from "./_components/ProductCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Store",
  description: "Merch, print and field guides that fund community scam investigations. We accept crypto only.",
};

// The store is a mosaic, not a uniform grid. It is built from small blocks, each its own
// four-column grid (two columns on a tablet, one on a phone), stacked down the page:
//
//   A  a feature tile (2 × 2) beside two standard tiles with a wide tile under them
//   B  a feature tile beside four standard tiles
//   C  a feature tile beside two wide tiles
//   W  two wide tiles side by side
//   S  a row of standard tiles
//
// Every block fills whole rows, so there are never holes, and no block puts a wide tile
// in the same row as standard ones, which is what would force a picture to be cropped or
// padded. Pictures are never cropped: see ProductCard.
type Block = { kind: "A" | "B" | "C" | "W" | "S"; size: number };
const SHAPES: Record<Block["kind"], TileVariant[]> = {
  A: ["feature", "standard", "standard", "wide"],
  B: ["feature", "standard", "standard", "standard", "standard"],
  C: ["feature", "wide", "wide"],
  W: ["wide", "wide"],
  S: ["standard", "standard", "standard", "standard"],
};
const block = (kind: Block["kind"], size = SHAPES[kind].length): Block => ({ kind, size });

// Which blocks to use for a run of n products (n is at most RUN).
const LAYOUTS: Record<number, Block[]> = {
  1: [block("S", 1)],
  2: [block("W")],
  3: [block("C")],
  4: [block("A")],
  5: [block("B")],
  6: [block("A"), block("W")],
  7: [block("A"), block("C")],
  8: [block("A"), block("A")],
  9: [block("A"), block("B")],
  10: [block("A"), block("W"), block("A")],
};
const RUN = 10;

const MONEY_GOES: [string, string][] = [
  ["62%", "moderation hours"],
  ["23%", "infrastructure"],
  ["15%", "legal fund"],
];

export default async function StorePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const active = category?.trim() || null;

  const [products, categoryRows] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true, ...(active ? { category: active } : {}) },
      orderBy: { createdAt: "asc" },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      distinct: ["category"],
      select: { category: true },
      orderBy: { category: "asc" },
    }),
  ]);

  const categories = categoryRows.map((r) => r.category);

  // Cut the list into runs of ten, and each run into its blocks. Feature blocks alternate
  // sides down the page (left, right, left…) so the eye does not meet the same shape twice.
  const blocks: { kind: Block["kind"]; items: typeof products; mirrored: boolean }[] = [];
  let featureBlocks = 0;
  for (let start = 0; start < products.length; start += RUN) {
    const run = products.slice(start, start + RUN);
    let at = 0;
    for (const b of LAYOUTS[run.length]) {
      const hasFeature = SHAPES[b.kind][0] === "feature";
      blocks.push({
        kind: b.kind,
        items: run.slice(at, at + b.size),
        mirrored: hasFeature && featureBlocks % 2 === 1,
      });
      if (hasFeature) featureBlocks += 1;
      at += b.size;
    }
  }

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="Store"
        title="The store"
        lede="Reader-funded since 2023. Every order funds moderation hours and server bills. No tokens, no presale, no roadmap. Just merch."
        aside={
          <p className="text-[14px] text-meta">Ships Mondays · Crypto only · Gift cards available</p>
        }
      />

      <nav className="flex flex-wrap items-center gap-2" aria-label="Filter by category">
        <FilterChip href="/store" label="All" active={!active} />
        {categories.map((c) => (
          <FilterChip
            key={c}
            href={`/store?category=${encodeURIComponent(c)}`}
            label={c}
            active={active === c}
          />
        ))}
      </nav>

      {products.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="Nothing in this aisle"
            hint={
              active
                ? `No products in “${active}” right now. Browse the full store.`
                : "The shelves are being restocked. Check back soon."
            }
            action={
              <ButtonLink href="/store" variant="primary" size="md">
                Back to all products
              </ButtonLink>
            }
          />
        </div>
      ) : (
        <div className="mt-8 flex flex-col gap-5 sm:gap-6">
          {blocks.map((b, n) => (
            <div
              key={b.items[0].id}
              className="grid grid-flow-dense grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4"
              // A mirrored block is the same grid laid out right to left (desktop only has
              // more than one tile per feature row); each tile's own text stays left to right.
              dir={b.mirrored ? "rtl" : undefined}
            >
              {b.items.map((p, i) => (
                <div key={p.id} dir="ltr" className="contents">
                  <ProductCard product={p} variant={SHAPES[b.kind][i]} eager={n === 0} />
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      <section className="mt-14 border border-rule bg-card p-6" aria-labelledby="money-h">
        <h2 id="money-h" className="kicker text-meta">
          Where the money goes
        </h2>
        <dl className="mt-4 flex flex-wrap gap-x-12 gap-y-5">
          {MONEY_GOES.map(([share, what]) => (
            <div key={what}>
              <dd className="font-display text-[28px] leading-none text-ink">{share}</dd>
              <dt className="mt-1.5 text-[14px] text-meta">{what}</dt>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
