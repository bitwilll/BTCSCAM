import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Tag, ButtonLink, PageHeader, SectionHeader } from "@/components/ui";
import { CryptoPay } from "@/components/crypto/CryptoPay";
import { CopyButton } from "@/components/crypto/CopyButton";
import { usd } from "@/lib/format";
import { TxHashForm } from "./_components/TxHashForm";

export const dynamic = "force-dynamic";

type TimelineEntry = { status: string; at: string; note: string };
type Shipping = { name?: string; address?: string; city?: string; country?: string; zip?: string };

const STATUS_TONE: Record<string, "black" | "warn" | "red" | "green" | "outline"> = {
  pending_payment: "warn",
  paid: "green",
  processing: "black",
  shipped: "black",
  delivered: "green",
  cancelled: "red",
};

const STATUS_HINT: Record<string, string> = {
  pending_payment: "Waiting for your crypto payment.",
  paid: "Payment confirmed on-chain. Preparing your order.",
  processing: "Your order is being packed.",
  shipped: "On its way. Track it with the number below.",
  delivered: "Delivered. Thanks for funding the watch.",
  cancelled: "This order was cancelled.",
};

const shortDate = (d: Date | string) =>
  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

const longDate = (d: Date | string) =>
  new Date(d).toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

export async function generateMetadata({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}): Promise<Metadata> {
  const { orderNumber } = await params;
  return {
    title: `Order ${orderNumber}`,
    description: "Order status and crypto payment tracking.",
  };
}

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;

  const [order, user] = await Promise.all([
    prisma.order.findUnique({ where: { orderNumber }, include: { items: true } }),
    getSession(),
  ]);

  if (!order) notFound();

  const isOwner = Boolean(user && order.userId && order.userId === user.id);
  const timeline = (Array.isArray(order.timeline) ? order.timeline : []) as TimelineEntry[];
  const orderedTimeline = [...timeline].reverse();

  const crumbs = [{ label: "Orders", href: "/orders" }, { label: order.orderNumber }];
  const statusTag = (
    <Tag tone={STATUS_TONE[order.status] ?? "outline"}>{order.status.replace(/_/g, " ")}</Tag>
  );

  // ── Non-owner: minimal read-only status view ──
  if (!isOwner) {
    return (
      <div className="page py-10 lg:py-14 fade-up">
        <PageHeader
          crumbs={crumbs}
          kicker="Order"
          title={`Order ${order.orderNumber}`}
          lede={STATUS_HINT[order.status] ?? undefined}
          aside={statusTag}
        />

        <div className="max-w-[720px]">
          <SectionHeader title="Status timeline" />
          <Timeline entries={orderedTimeline} />

          <div className="mt-10 border border-rule bg-card p-6">
            <p className="text-[16px] leading-[1.55] text-body-2">
              You&apos;re viewing a limited status page. Log in as the account that placed this order
              to see items, shipping and payment details, or look it up with your email on the
              tracking page.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <ButtonLink href={`/login?next=/orders/${order.orderNumber}`} variant="primary" size="md">
                Log in
              </ButtonLink>
              <ButtonLink href={`/track?order=${order.orderNumber}`} variant="ghost" size="md">
                Track by email
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Owner: full order view ──
  const shipping = (order.shipping ?? {}) as unknown as Shipping;
  const isPending = order.status === "pending_payment";

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        crumbs={crumbs}
        kicker="Order"
        title={`Order ${order.orderNumber}`}
        lede={`Placed ${shortDate(order.createdAt)}. ${STATUS_HINT[order.status] ?? ""}`}
        aside={statusTag}
      >
        {isPending && (
          <p className="inline-flex items-center gap-2 border border-safe px-4 py-3 text-[15px] font-semibold text-safe">
            ✓ Order placed. Confirmation is in your desk.
          </p>
        )}
      </PageHeader>

      <div className="grid gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
        <div className="flex min-w-0 flex-col gap-14">
          {/* ── Payment instructions ── */}
          {isPending && (
            <section>
              <SectionHeader title="Complete your payment" />
              <p className="mb-5 max-w-[720px] text-[16px] leading-[1.6] text-body-2">
                Send exactly <strong className="font-semibold text-ink">{usd(order.totalUsd)}</strong>{" "}
                worth of <strong className="font-semibold text-ink">{order.cryptoMethod}</strong> to
                the address below.
                {order.cryptoNetwork ? ` Network: ${order.cryptoNetwork}.` : ""} Then record your
                transaction hash so we can confirm it.
              </p>

              {order.cryptoMethod ? (
                <CryptoPay methods={[order.cryptoMethod]} />
              ) : (
                <div className="border border-rule bg-surface-dim p-6 text-[16px] text-meta">
                  No payment method on file for this order.
                </div>
              )}

              {order.cryptoAddress && (
                <div className="mt-4 border border-rule bg-surface-dim p-4">
                  <div className="kicker text-meta">Send-to address for this order</div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                    <code className="mono min-w-0 break-all text-[15px] leading-[1.5] text-ink">
                      {order.cryptoAddress}
                    </code>
                    <CopyButton value={order.cryptoAddress} label="Copy address" />
                  </div>
                </div>
              )}

              <div className="mt-4">
                <TxHashForm orderNumber={order.orderNumber} existingTxHash={order.txHash} />
              </div>
            </section>
          )}

          {/* ── Tracking ── */}
          {order.status === "shipped" && order.trackingNumber && (
            <section className="border border-rule bg-card p-6">
              <div className="kicker text-meta">Shipment tracking</div>
              <div className="mono mt-2 break-all text-[20px] font-semibold text-ink">
                {order.trackingNumber}
              </div>
              {order.trackingCarrier && (
                <div className="mt-1.5 text-[14px] text-meta">Carrier: {order.trackingCarrier}</div>
              )}
            </section>
          )}

          {/* ── Items ── */}
          <section>
            <SectionHeader title="Items" className="!mb-0" />
            <table className="w-full border-collapse text-left text-[15px]">
              <thead>
                <tr className="border-b border-rule">
                  <th scope="col" className="kicker py-2.5 font-semibold text-meta">
                    Item
                  </th>
                  <th scope="col" className="kicker py-2.5 text-right font-semibold text-meta max-sm:hidden">
                    Price
                  </th>
                  <th scope="col" className="kicker py-2.5 pl-4 text-right font-semibold text-meta">
                    Qty
                  </th>
                  <th scope="col" className="kicker py-2.5 pl-4 text-right font-semibold text-meta">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id} className="border-b border-rule">
                    <td className="py-3.5 pr-4 font-semibold text-ink">{item.name}</td>
                    <td className="mono whitespace-nowrap py-3.5 text-right text-body-2 max-sm:hidden">
                      {usd(item.priceUsd)}
                    </td>
                    <td className="py-3.5 pl-4 text-right text-body-2">{item.quantity}</td>
                    <td className="mono whitespace-nowrap py-3.5 pl-4 text-right text-ink">
                      {usd(item.priceUsd * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" className="py-3.5 text-left font-semibold text-ink">
                    Total
                  </th>
                  <td className="max-sm:hidden" />
                  <td />
                  <td className="mono whitespace-nowrap py-3.5 pl-4 text-right text-[18px] font-semibold text-ink">
                    {usd(order.totalUsd)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </section>

          {/* ── Status timeline ── */}
          <section>
            <SectionHeader title="Status timeline" />
            <Timeline entries={orderedTimeline} />
          </section>
        </div>

        {/* ── Summary ── */}
        <aside className="flex flex-col gap-6">
          <div className="border border-rule bg-card p-6">
            <h2 className="kicker border-b border-ink pb-2.5 text-meta">Order summary</h2>
            <dl className="text-[15px]">
              <div className="flex items-baseline justify-between gap-4 border-b border-rule py-3">
                <dt className="text-body-2">Method</dt>
                <dd className="font-semibold text-ink">{order.cryptoMethod ?? "—"}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-b border-rule py-3">
                <dt className="text-body-2">Subtotal</dt>
                <dd className="mono text-ink">{usd(order.subtotalUsd)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-3">
                <dt className="font-semibold text-ink">Total</dt>
                <dd className="mono text-[18px] font-semibold text-ink">{usd(order.totalUsd)}</dd>
              </div>
            </dl>
            {order.txHash && (
              <div className="border-t border-rule pt-4">
                <div className="kicker text-meta">Transaction hash</div>
                <code className="mono mt-1.5 block break-all text-[13px] leading-[1.5] text-ink">
                  {order.txHash}
                </code>
              </div>
            )}
          </div>

          <div className="border border-rule bg-card p-6">
            <h2 className="kicker border-b border-ink pb-2.5 text-meta">Shipping to</h2>
            <div className="mt-4 text-[15px] leading-[1.6] text-body-2">
              {shipping.name && <div className="font-semibold text-ink">{shipping.name}</div>}
              {shipping.address && <div>{shipping.address}</div>}
              <div>{[shipping.city, shipping.zip].filter(Boolean).join(", ")}</div>
              {shipping.country && <div>{shipping.country}</div>}
            </div>
            <div className="mt-3 break-all text-[14px] text-meta">{order.email}</div>
          </div>

          <Link
            href="/orders"
            className="text-[14px] font-semibold text-accent hover:underline underline-offset-4"
          >
            ← All orders
          </Link>
        </aside>
      </div>
    </div>
  );
}

// Status history, newest first. The current status sits on a quiet band.
function Timeline({ entries }: { entries: TimelineEntry[] }) {
  if (entries.length === 0) {
    return <p className="text-[16px] text-meta">No status updates yet.</p>;
  }
  return (
    <ol className="border border-rule bg-card">
      {entries.map((e, i) => (
        <li
          key={i}
          className={`flex flex-wrap items-baseline gap-x-3 gap-y-1.5 border-b border-rule px-4 py-3.5 last:border-b-0 ${
            i === 0 ? "bg-surface-dim" : ""
          }`}
        >
          <Tag tone={STATUS_TONE[e.status] ?? "outline"}>{e.status.replace(/_/g, " ")}</Tag>
          {e.at && <span className="text-[13px] text-meta">{longDate(e.at)}</span>}
          {e.note && (
            <span className="w-full break-words text-[15px] leading-[1.5] text-body-2 sm:w-auto sm:flex-1">
              {e.note}
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}
