/* eslint-disable @next/next/no-img-element -- product pictures keep their own proportions, whatever they are */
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

// Mosaic tile shapes.
//   standard  one column: picture on top, copy below
//   feature   two columns wide and, on the desktop grid, two rows tall: a large picture
//             with the description
//   wide      two columns wide, one row: picture beside the copy
//
// The rule for every shape: the picture is never cropped and never stretched. It is a
// plain <img> at the full width of its box and its own height, so a 4:3 drawing and a
// near-square photo both show whole. Where a tile is taller than its picture needs, the
// copy takes up the slack, not the picture.
//
// On a phone every tile is the same single-column card.
export type TileVariant = "standard" | "feature" | "wide";

const TILE: Record<TileVariant, string> = {
  standard: "",
  feature: "sm:col-span-2 lg:row-span-2",
  wide: "sm:col-span-2 sm:flex-row",
};

export function ProductCard({
  product,
  variant = "standard",
  eager = false,
}: {
  product: ProductLike;
  variant?: TileVariant;
  /** Load the picture straight away: for the first tiles on the page. */
  eager?: boolean;
}) {
  const wide = variant === "wide";
  const feature = variant === "feature";
  const large = wide || feature;
  const images = toStrArray(product.imageLabels);
  const alt = (images[0] || product.name).replace(/[[\]]/g, "").trim();
  const href = `/store/${product.slug}`;

  return (
    <article
      className={`flex h-full min-w-0 flex-col border border-rule bg-card hover:border-ink ${TILE[variant]}`}
    >
      {/* Wide tile: the picture sits inset in its half, centred, so any spare height shows
          as even margin around it. */}
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        className={`block flex-none bg-surface-dim ${
          wide ? "sm:flex sm:w-1/2 sm:items-center sm:bg-card sm:p-5" : ""
        }`}
      >
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt=""
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            className="block h-auto w-full"
          />
        ) : (
          <div className="aspect-[4/3] bg-surface-dim" role="img" aria-label={alt} />
        )}
      </Link>

      <div
        className={`flex flex-1 flex-col border-t border-rule p-5 ${
          wide ? "sm:justify-center sm:border-l sm:border-t-0 sm:p-6" : ""
        } ${feature ? "sm:p-6 lg:p-7" : ""}`}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="kicker text-meta">{product.category}</span>
          {product.badge && <Tag tone="black">{product.badge}</Tag>}
        </div>
        <Link
          href={href}
          className={`mt-2 font-display leading-[1.25] text-ink hover:underline underline-offset-4 decoration-1 ${
            feature ? "text-[20px] sm:text-[24px] lg:text-[28px]" : wide ? "text-[18px] sm:text-[21px]" : "text-[18px]"
          }`}
        >
          {product.name}
        </Link>
        {/* Only the two large tiles have room for the description. */}
        {large && (
          <p
            className={`mt-2 hidden max-w-[56ch] text-[15px] leading-[1.55] text-body-2 sm:block ${
              wide ? "sm:line-clamp-3" : ""
            }`}
          >
            {product.description}
          </p>
        )}
        <div className={`mono mt-2 text-ink ${feature ? "text-[15px] sm:text-[18px]" : "text-[15px]"}`}>
          {usd(product.priceUsd)}
        </div>
        {/* mt-auto: the button sits on the tile's bottom edge, so buttons line up along a row. */}
        <div className={`mt-auto pt-4 ${large ? "sm:max-w-[240px]" : ""}`}>
          <QuickAdd productId={product.id} />
        </div>
      </div>
    </article>
  );
}
