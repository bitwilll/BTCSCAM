import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/guards";
import { PageHeader, SectionHeader } from "@/components/ui";
import { CryptoPay } from "@/components/crypto/CryptoPay";
import { usd, toStrArray } from "@/lib/format";
import { payableMethods } from "@/lib/wallets";
import { CheckoutForm } from "./_components/CheckoutForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Confirm shipping and pay with crypto. No cards, no processors.",
};

export default async function CheckoutPage() {
  const user = await requireUser("/checkout");

  const items = await prisma.cartItem.findMany({
    where: { userId: user.id },
    include: { product: true },
    orderBy: { createdAt: "asc" },
  });

  if (items.length === 0) redirect("/cart");

  const subtotal = items.reduce((sum, i) => sum + i.product.priceUsd * i.quantity, 0);
  const methods = await payableMethods();

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        crumbs={[{ label: "Store", href: "/store" }, { label: "Checkout" }]}
        kicker="Checkout"
        title="Confirm and pay in crypto"
        lede="Enter where it ships, pick a coin, and we'll generate your payment address. Nothing is charged until you send."
      />

      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:items-start">
        {/* ── Form + payment ── */}
        <div>
          <CheckoutForm defaultEmail={user.email} methods={methods.length ? methods : undefined} />

          <section className="mt-14">
            <SectionHeader title="Accepted coins" />
            <p className="mb-5 max-w-[720px] text-[16px] leading-[1.55] text-body-2">
              Preview the wallets below. Your order confirmation shows the single address to send to.
            </p>
            <CryptoPay />
          </section>
        </div>

        {/* ── Order summary ── */}
        <aside className="border border-rule bg-card p-6">
          <h2 className="kicker border-b border-ink pb-2.5 text-meta">Order summary</h2>
          <ul>
            {items.map((item) => {
              const cover = toStrArray(item.product.imageLabels)[0] || item.product.category;
              return (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-4 border-b border-rule py-3.5"
                >
                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold leading-[1.35] text-ink">
                      {item.product.name}
                    </div>
                    <div className="mt-0.5 text-[13px] text-meta">
                      {cover} · ×{item.quantity}
                    </div>
                  </div>
                  <span className="mono whitespace-nowrap text-[15px] text-ink">
                    {usd(item.product.priceUsd * item.quantity)}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="flex items-baseline justify-between gap-4 py-3.5">
            <span className="text-[15px] font-semibold text-ink">Total</span>
            <span className="mono text-[18px] font-semibold text-ink">{usd(subtotal)}</span>
          </div>
          <p className="text-[14px] leading-[1.5] text-meta">Free shipping over $50 · Crypto only</p>
          <p className="mt-2 text-[13px] leading-[1.5] text-meta">
            Ships worldwide · 30-day returns · 100% of profit funds the watchdesk
          </p>
        </aside>
      </div>
    </div>
  );
}
