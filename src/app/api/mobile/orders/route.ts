import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { PRIVILEGES as PV, ORDER_STATUSES } from "@/lib/constants";
import { json, mobileAuth } from "@/lib/mobile";

/**
 * Store orders, newest first. `?status=` narrows to one status. `?after=<ISO time>`
 * returns only orders placed after that moment, which is how the app notices new ones.
 */
export async function GET(request: NextRequest) {
  const auth = await mobileAuth([PV.ORDER_MANAGE]);
  if ("response" in auth) return auth.response;

  const q = request.nextUrl.searchParams;
  const status = q.get("status") ?? "";
  const afterRaw = q.get("after");
  const after = afterRaw ? new Date(afterRaw) : null;

  const where = {
    ...((ORDER_STATUSES as readonly string[]).includes(status) ? { status } : {}),
    ...(after && !Number.isNaN(after.getTime()) ? { createdAt: { gt: after } } : {}),
  };

  // Taken before the query, so an order placed while it runs is not skipped next time.
  const serverTime = new Date().toISOString();
  const [orders, counts] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { items: true, user: { select: { displayName: true, username: true } } },
    }),
    prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  return json({
    ok: true,
    // With no orders yet, the app sends this back as `after` on its next check.
    serverTime,
    counts: Object.fromEntries(counts.map((c) => [c.status, c._count._all])),
    orders: orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      email: o.email,
      customer: o.user?.displayName ?? null,
      totalUsd: o.totalUsd,
      cryptoMethod: o.cryptoMethod,
      cryptoNetwork: o.cryptoNetwork,
      txHash: o.txHash,
      shipping: o.shipping,
      timeline: o.timeline,
      trackingCarrier: o.trackingCarrier,
      trackingNumber: o.trackingNumber,
      createdAt: o.createdAt.toISOString(),
      paidAt: o.paidAt?.toISOString() ?? null,
      items: o.items.map((i) => ({ name: i.name, priceUsd: i.priceUsd, quantity: i.quantity })),
    })),
  });
}
