import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/guards";
import { PageHeader, EmptyState, ButtonLink, Tag } from "@/components/ui";
import { usd } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your Orders",
  description: "Track your store orders and crypto payments.",
};

const STATUS_TONE: Record<string, "black" | "warn" | "red" | "green" | "outline"> = {
  pending_payment: "warn",
  paid: "green",
  processing: "black",
  shipped: "black",
  delivered: "green",
  cancelled: "red",
};

// One column template for the header row and every order row.
const COLS =
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 px-1 sm:grid-cols-[minmax(0,1fr)_170px_110px]";

const shortDate = (d: Date) =>
  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export default async function OrdersPage() {
  const user = await requireUser("/orders");

  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        crumbs={[{ label: "My desk", href: "/desk" }, { label: "Orders" }]}
        kicker="Store"
        title="Your orders"
        lede="Every order and its crypto payment status, newest first."
        aside={
          <ButtonLink href="/store" variant="ghost" size="md">
            Visit the store
          </ButtonLink>
        }
      />

      {orders.length === 0 ? (
        <EmptyState
          title="No orders yet"
          hint="When you buy from the store, your orders and payment tracking show up here."
          action={
            <ButtonLink href="/store" variant="primary" size="md">
              Visit the store
            </ButtonLink>
          }
        />
      ) : (
        <div>
          <div className={`${COLS} border-b border-ink pb-2.5 max-sm:hidden`} aria-hidden="true">
            <span className="kicker text-meta">Order</span>
            <span className="kicker text-meta">Status</span>
            <span className="kicker text-right text-meta">Total</span>
          </div>
          <ul className="max-sm:border-t max-sm:border-ink">
            {orders.map((order) => {
              const units = order.items.reduce((sum, i) => sum + i.quantity, 0);
              return (
                <li key={order.id}>
                  <Link
                    href={`/orders/${order.orderNumber}`}
                    className={`group ${COLS} border-b border-rule py-4 text-[15px] hover:bg-surface-dim hover:no-underline`}
                  >
                    <span className="min-w-0">
                      <span className="mono block truncate text-[16px] font-semibold text-ink group-hover:underline underline-offset-4">
                        {order.orderNumber}
                      </span>
                      <span className="mt-1 block text-[13px] text-meta">
                        {shortDate(order.createdAt)} · {units} item{units === 1 ? "" : "s"}
                        {order.cryptoMethod ? ` · ${order.cryptoMethod}` : ""}
                      </span>
                    </span>
                    <span className="max-sm:col-start-1 max-sm:row-start-2 max-sm:mt-2.5">
                      <Tag tone={STATUS_TONE[order.status] ?? "outline"}>
                        {order.status.replace(/_/g, " ")}
                      </Tag>
                    </span>
                    <span className="mono text-right text-ink max-sm:col-start-2 max-sm:row-start-1">
                      {usd(order.totalUsd)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
