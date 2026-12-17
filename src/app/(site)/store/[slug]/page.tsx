import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { PageHeader, Tag, SectionHeader } from "@/components/ui";
import { usd, toStrArray } from "@/lib/format";
import { ProductCard } from "../_components/ProductCard";
import { AddToCart } from "./_components/AddToCart";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findUnique({ where: { slug } });
  if (!product) return { title: "Product not found" };
  return {
    title: `${product.name} — Store`,
    description: product.description,
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const product = await prisma.product.findUnique({ where: { slug } });
  if (!product || !product.isActive) notFound();

  const related = await prisma.product.findMany({
    where: { isActive: true, category: product.category, id: { not: product.id } },
    orderBy: { createdAt: "asc" },
    take: 3,
  });

  const images = toStrArray(product.imageLabels);
  const alt = (images[0] || product.name).replace(/[[\]]/g, "").trim();
  const inStock = product.stock > 0;

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        crumbs={[
          { label: "Store", href: "/store" },
          {
            label: product.category.charAt(0).toUpperCase() + product.category.slice(1),
            href: `/store?category=${encodeURIComponent(product.category)}`,
          },
          { label: product.name },
        ]}
        kicker={product.category}
        title={product.name}
        aside={
          <div className="flex items-center gap-4">
            <span className="font-display text-[32px] leading-none text-ink">
              {usd(product.priceUsd)}
            </span>
            {inStock ? <Tag tone="green">In stock</Tag> : <Tag tone="red">Sold out</Tag>}
          </div>
        }
      />

      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-2">
        {/* ── Image ── */}
        {/* The whole picture at its own proportions: never cropped, never stretched. */}
        <div className="self-start border border-rule bg-surface-dim">
          {product.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.imageUrl} alt={alt} className="block h-auto w-full" />
          ) : (
            <div className="aspect-[4/3]" role="img" aria-label={alt} />
          )}
        </div>

        {/* ── Detail ── */}
        <div className="max-w-[560px]">
          {product.badge && (
            <div className="mb-4">
              <Tag tone="black">{product.badge}</Tag>
            </div>
          )}
          <p className="text-[18px] leading-[1.65] text-body-2" style={{ textWrap: "pretty" }}>
            {product.description}
          </p>
          <p className="mt-4 text-[14px] text-meta">Crypto only: BTC · LN · USDC</p>

          <div className="mt-6 border-t border-rule pt-6">
            {inStock ? (
              <AddToCart productId={product.id} />
            ) : (
              <p className="text-[16px] leading-[1.5] text-meta">
                This item is currently sold out. Follow The Rug Report for restock alerts.
              </p>
            )}
          </div>

          <div className="mt-8 border border-rule bg-card p-5">
            <div className="kicker text-meta">Where your money goes</div>
            <p className="mt-2 text-[15px] leading-[1.55] text-body-2">
              100% of store proceeds fund investigations, the community Scam Database and victim
              support. Not financial advice, just a good tee.
            </p>
          </div>
        </div>
      </div>

      {/* ── Related ── */}
      {related.length > 0 && (
        <section className="mt-16">
          <SectionHeader title="More in this category" action={{ label: "Open store", href: "/store" }} />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
