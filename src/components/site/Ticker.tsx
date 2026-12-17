import Link from "next/link";
import { prisma } from "@/lib/db";
import { getTickerPrices } from "@/lib/ticker";

type Price = { symbol: string; priceUsd: number; changePct: number };
type AlertItem = { title: string };

function fmtPrice(p: number): string {
  if (p >= 1000) return `$${p.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
  if (p >= 1) return `$${p.toFixed(2)}`;
  return `$${p.toFixed(4)}`;
}

// v4 ticker: dark strip, items separated by 1px #26261F rules, mono prices,
// red SCAM ALERT chips linking to /alerts. No LIVE badge.
function TickerContent({ prices, alerts }: { prices: Price[]; alerts: AlertItem[] }) {
  const nodes: React.ReactNode[] = [];
  prices.forEach((p, i) => {
    const up = p.changePct >= 0;
    nodes.push(
      <div
        key={`p-${i}`}
        className="flex items-center gap-2.5 px-5 py-[7px] border-r border-dark-line whitespace-nowrap"
      >
        <span className="mono font-semibold text-[13px] text-faint">{p.symbol}</span>
        <span className="mono font-medium text-[13px] text-paper">{fmtPrice(p.priceUsd)}</span>
        <span className={`mono font-semibold text-[13px] ${up ? "text-up" : "text-down"}`}>
          {up ? "+" : "−"}
          {Math.abs(p.changePct).toFixed(2)}%
        </span>
      </div>,
    );
    if ((i + 1) % 3 === 0 && alerts.length) {
      const a = alerts[Math.floor(i / 3) % alerts.length];
      nodes.push(
        <div
          key={`a-${i}`}
          className="flex items-center gap-2.5 px-5 py-[7px] border-r border-dark-line whitespace-nowrap text-[13px]"
        >
          <span className="bg-danger text-white px-2 py-[2px] text-[11px] font-bold uppercase tracking-[.08em]">
            Alert
          </span>
          <Link href="/alerts" tabIndex={-1} className="text-paper hover:underline underline-offset-[3px]">
            {a.title}
          </Link>
        </div>,
      );
    }
  });
  return <>{nodes}</>;
}

export async function Ticker() {
  const [prices, alerts] = await Promise.all([
    getTickerPrices(prisma).catch(() => []),
    prisma.alert
      .findMany({ where: { isActive: true }, orderBy: { createdAt: "desc" }, take: 6 })
      .catch(() => []),
  ]);

  // Last-resort fallback (empty DB + API unreachable): real BTC snapshot from 2026-07-22.
  const priceData: Price[] = prices.length
    ? prices.map((p) => ({ symbol: p.symbol, priceUsd: p.priceUsd, changePct: p.changePct }))
    : [{ symbol: "BTC", priceUsd: 66249, changePct: 1.67 }];
  const alertData: AlertItem[] = alerts.map((a) => ({ title: a.title }));

  return (
    <div className="bg-dark text-ticker flex items-stretch overflow-hidden" aria-label="Market prices and active alerts">
      <div className="overflow-hidden flex-1">
        <div className="ticker-track">
          <TickerContent prices={priceData} alerts={alertData} />
          <TickerContent prices={priceData} alerts={alertData} />
        </div>
      </div>
    </div>
  );
}
