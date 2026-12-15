import Link from "next/link";
import { Tag } from "@/components/ui";
import { usd, toStrArray } from "@/lib/format";
import { QuickAdd } from "./QuickAdd";

type ProductLike = {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceUsd: number;
  category: string;
  imageLabels: unknown;
  imageUrl?: string | null;
  badge: string | null;
};

// Mosaic tile shapes (desktop only; every tile is a plain card on small screens):
// feature = 2×2 with a tall image · wide = 2×1 with the image beside the copy ·
// tall = 1×2 · standard = 1×1.
export type TileVariant = "standard" | "feature" | "wide" | "tall";

const TILE: Record<TileVariant, string> = {
  standard: "",
  feature: "lg:col-span-2 lg:row-span-2",
  wide: "lg:col-span-2 lg:flex-row",
  tall: "lg:row-span-2",
};

// v4 store card: white + shadow-card, image top (4/3, hatch fallback),
// category kicker, 700 18px Geist name (products are caps-named), ink ADD button.
export function ProductCard({
  product,
  variant = "standard",
}: {
  product: ProductLike;
  variant?: TileVariant;
}) {
  const wide = variant === "wide";
  const stretch = variant === "feature" || variant === "tall";
  const big = variant === "feature";
  const images = toStrArray(product.imageLabels);
  const alt = (images[0] || product.name).replace(/[[\]]/g, "").trim();

  return (
    <article
      className={`group flex h-full min-w-0 flex-col ${TILE[variant]} bg-white shadow-card transition-[transform,box-shadow] duration-150 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[6px_6px_0_#101010]`}
    >
      <Link
        href={`/store/${product.slug}`}
        className={`flex flex-col border-b border-ink ${stretch ? "lg:flex-1" : ""} ${
          wide ? "lg:w-[54%] lg:flex-none lg:border-b-0 lg:border-r" : ""
        }`}
      >
        {product.imageUrl ? (
          <div
            className={`bg-surface-alt bg-cover bg-center aspect-[4/3] ${
              stretch || wide ? "lg:aspect-auto lg:min-h-[240px] lg:flex-1" : ""
            }`}
            style={{ backgroundImage: `url(${product.imageUrl})` }}
            role="img"
            aria-label={alt}
          />
        ) : (
          <div
            className={`hatch aspect-[4/3] ${stretch || wide ? "lg:aspect-auto lg:min-h-[240px] lg:flex-1" : ""}`}
            role="img"
            aria-label={alt}
          />
        )}
      </Link>
      <div
        className={`flex flex-col gap-2 px-[18px] pt-4 pb-[18px] ${stretch ? "flex-1 lg:flex-none" : "flex-1"} ${
          wide ? "lg:justify-center lg:px-6" : ""
        }`}
      >
        <div className="flex items-center gap-2.5">
          <span className="kicker text-meta">{product.category}</span>
          {product.badge && <Tag tone="black">{product.badge}</Tag>}
        </div>
        <div className="flex items-baseline justify-between gap-2.5">
          <Link
            href={`/store/${product.slug}`}
            className={`min-w-0 font-bold leading-[1.3] text-ink hover:underline underline-offset-4 ${
              big ? "text-[18px] lg:text-[24px]" : "text-[18px]"
            }`}
          >
            {product.name}
          </Link>
          <span className="flex-none font-bold text-[18px] text-ink">{usd(product.priceUsd)}</span>
        </div>
        <p className={`${wide ? "line-clamp-3" : "line-clamp-2"} text-[16px] leading-[1.5] text-body-2`}>{product.description}</p>
        <div className="mt-auto pt-2">
          <QuickAdd productId={product.id} />
        </div>
      </div>
    </article>
  );
}
