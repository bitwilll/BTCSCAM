import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { PageHeader, EmptyState, ButtonLink } from "@/components/ui";
import { usd } from "@/lib/format";
import { CartControls } from "./_components/CartControls";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your Cart",
  description: "Review the merch funding the watch before crypto checkout.",
};

export default async function CartPage() {
  const user = await getSession();

  const crumbs = [{ label: "Store", href: "/store" }, { label: "Cart" }];

  if (!user) {
    return (
      <div className="page py-10 lg:py-14 fade-up">
        <PageHeader crumbs={crumbs} kicker="Store" title="Your cart" />
        <EmptyState
          title="Sign in to start a cart"
          hint="Your cart is tied to your account so it follows you across devices. Log in or create a free account to shop."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <ButtonLink href="/login?next=/cart" variant="primary" size="md">
                Log in
              </ButtonLink>
              <ButtonLink href="/store" variant="ghost" size="md">
                Browse store
              </ButtonLink>
            </div>
          }
        />
      </div>
    );
  }

  const items = await prisma.cartItem.findMany({
    where: { userId: user.id },
    include: { product: true },
    orderBy: { createdAt: "asc" },
  });

  const subtotal = items.reduce((sum, i) => sum + i.product.priceUsd * i.quantity, 0);
  const totalUnits = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        crumbs={crumbs}
        kicker="Store"
        title="Your cart"
        lede={
          items.length > 0
            ? `${totalUnits} item${totalUnits === 1 ? "" : "s"} funding the community watch.`
            : undefined
        }
      />

      {items.length === 0 ? (
        <EmptyState
          title="Your cart is empty"
          hint="The swag funds the watch."
          action={
            <ButtonLink href="/store" variant="primary" size="md">
              Browse the store
            </ButtonLink>
          }
        />
      ) : (
        <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
          {/* ── Items ── */}
          <div>
            <table className="w-full border-collapse text-left text-[15px]">
              <thead>
                <tr className="border-b border-ink">
                  <th scope="col" className="kicker pb-2.5 font-semibold text-meta">
                    Item
                  </th>
                  <th scope="col" className="kicker pb-2.5 text-right font-semibold text-meta">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const lineTotal = item.product.priceUsd * item.quantity;
                  return (
                    <tr key={item.id} className="border-b border-rule align-top">
                      <td className="py-5 pr-4">
                        <div className="flex gap-4">
                          <Link
                            href={`/store/${item.product.slug}`}
                            className="h-[60px] w-20 flex-none border border-rule bg-surface-dim bg-contain bg-center bg-no-repeat hover:border-ink"
                            style={
                              item.product.imageUrl
                                ? { backgroundImage: `url(${item.product.imageUrl})` }
                                : undefined
                            }
                            aria-label={item.product.name}
                          />
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/store/${item.product.slug}`}
                              className="font-display text-[18px] leading-[1.3] text-ink hover:underline underline-offset-4 decoration-1"
                            >
                              {item.product.name}
                            </Link>
                            <div className="mt-1 text-[14px] text-meta">
                              <span className="capitalize">{item.product.category}</span> ·{" "}
                              {usd(item.product.priceUsd)} each
                            </div>
                            <CartControls itemId={item.id} quantity={item.quantity} />
                          </div>
                        </div>
                      </td>
                      <td className="mono whitespace-nowrap py-5 text-right text-[15px] text-ink">
                        {usd(lineTotal)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="mt-6">
              <Link
                href="/store"
                className="text-[14px] font-semibold text-accent hover:underline underline-offset-4"
              >
                ← Keep shopping
              </Link>
            </div>
          </div>

          {/* ── Order summary ── */}
          <aside className="border border-rule bg-card p-6">
            <h2 className="kicker border-b border-ink pb-2.5 text-meta">Order summary</h2>
            <dl className="text-[15px]">
              <div className="flex items-baseline justify-between gap-4 border-b border-rule py-3">
                <dt className="text-body-2">Items</dt>
                <dd className="text-ink">{totalUnits}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-3">
                <dt className="font-semibold text-ink">Total</dt>
                <dd className="mono text-[18px] font-semibold text-ink">{usd(subtotal)}</dd>
              </div>
            </dl>
            <p className="text-[14px] leading-[1.5] text-meta">
              Free shipping over $50 · Crypto only: BTC · LN · USDC
            </p>
            <ButtonLink href="/checkout" variant="primary" size="lg" full className="mt-5">
              Checkout →
            </ButtonLink>
            <p className="mt-4 text-[13px] leading-[1.5] text-meta">
              Ships worldwide · 30-day returns · 100% of profit funds the watchdesk
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
