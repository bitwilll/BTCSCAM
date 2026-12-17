import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { PageHeader, Tag, SectionHeader } from "@/components/ui";
import { usd } from "@/lib/format";
import { TrackForm } from "./_components/TrackForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Track an Order",
  description: "Look up any store order's status with your order number and email.",
};

type TimelineEntry = { status: string; at: string; note: string };

const STATUS_TONE: Record<string, "black" | "warn" | "red" | "green" | "outline"> = {
  pending_payment: "warn",
  paid: "green",
  processing: "black",
  shipped: "black",
  delivered: "green",
  cancelled: "red",
};

const STATUS_HINT: Record<string, string> = {
  pending_payment: "Waiting for crypto payment.",
  paid: "Payment confirmed on-chain. Preparing the order.",
  processing: "Order is being packed.",
  shipped: "On its way.",
  delivered: "Delivered.",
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

export default async function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; email?: string }>;
}) {
  const { order: orderParam, email: emailParam } = await searchParams;
  const orderNumber = orderParam?.trim() || "";
  const email = emailParam?.trim().toLowerCase() || "";
  const lookedUp = Boolean(orderNumber && email);

  const order = lookedUp
    ? await prisma.order.findFirst({
        where: { orderNumber, email },
        include: { items: true },
      })
    : null;

  const timeline = order
    ? [...((Array.isArray(order.timeline) ? order.timeline : []) as TimelineEntry[])].reverse()
    : [];

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        crumbs={[{ label: "Store", href: "/store" }, { label: "Track an order" }]}
        kicker="Order tracking"
        title="Track an order"
        lede="No account needed. Enter the order number from your confirmation and the email you used at checkout."
      />

      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lg:items-start">
        <div className="border border-rule bg-card p-6">
          <h2 className="kicker mb-5 border-b border-ink pb-2.5 text-meta">Look up an order</h2>
          <TrackForm defaultOrder={orderNumber} defaultEmail={emailParam ?? ""} />
        </div>

        <div className="min-w-0">
          {!lookedUp ? (
            <div className="border border-dashed border-line-strong bg-surface-dim px-6 py-12 text-center">
              <p className="text-[16px] text-meta">
                Enter your order number and email to see live status.
              </p>
            </div>
          ) : !order ? (
            <div className="border border-rule bg-card p-6">
              <p className="font-display text-[22px] text-ink">No match found</p>
              <p className="mt-2 max-w-[60ch] text-[16px] leading-[1.55] text-body-2">
                We couldn&apos;t find an order with number{" "}
                <span className="mono font-semibold text-ink">{orderNumber}</span> and that email.
                Double-check both and try again.
              </p>
            </div>
          ) : (
            <div>
              {/* ── Order summary ── */}
              <div className="border border-rule bg-card p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink pb-3">
                  <span className="mono break-all text-[20px] font-semibold text-ink">
                    {order.orderNumber}
                  </span>
                  <Tag tone={STATUS_TONE[order.status] ?? "outline"}>
                    {order.status.replace(/_/g, " ")}
                  </Tag>
                </div>
                <dl className="text-[15px]">
                  <div className="flex items-baseline justify-between gap-4 border-b border-rule py-3">
                    <dt className="text-body-2">Placed</dt>
                    <dd className="text-ink">{shortDate(order.createdAt)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4 py-3">
                    <dt className="font-semibold text-ink">Total</dt>
                    <dd className="mono text-[18px] font-semibold text-ink">{usd(order.totalUsd)}</dd>
                  </div>
                </dl>
                {STATUS_HINT[order.status] && (
                  <p className="text-[15px] leading-[1.5] text-body-2">{STATUS_HINT[order.status]}</p>
                )}

                {order.status === "shipped" && order.trackingNumber && (
                  <div className="mt-5 border border-rule bg-surface-dim p-4">
                    <div className="kicker text-meta">Tracking number</div>
                    <div className="mono mt-1.5 break-all text-[18px] font-semibold text-ink">
                      {order.trackingNumber}
                    </div>
                    {order.trackingCarrier && (
                      <div className="mt-1 text-[14px] text-meta">{order.trackingCarrier}</div>
                    )}
                  </div>
                )}
              </div>

              <section className="mt-10">
                <SectionHeader title="Status timeline" />
                {timeline.length === 0 ? (
                  <p className="text-[16px] text-meta">No status updates yet.</p>
                ) : (
                  <ol className="border border-rule bg-card">
                    {timeline.map((e, i) => (
                      <li
                        key={i}
                        className={`flex flex-wrap items-baseline gap-x-3 gap-y-1.5 border-b border-rule px-4 py-3.5 last:border-b-0 ${
                          i === 0 ? "bg-surface-dim" : ""
                        }`}
                      >
                        <Tag tone={STATUS_TONE[e.status] ?? "outline"}>
                          {e.status.replace(/_/g, " ")}
                        </Tag>
                        {e.at && <span className="text-[13px] text-meta">{longDate(e.at)}</span>}
                        {e.note && (
                          <span className="w-full break-words text-[15px] leading-[1.5] text-body-2 sm:w-auto sm:flex-1">
                            {e.note}
                          </span>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
