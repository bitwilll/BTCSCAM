import { prisma } from "@/lib/db";
import { isPlaceholderAddress } from "@/lib/constants";
import { addressQr } from "@/lib/wallets";
import { CryptoPaymentPanel, type WalletView } from "./CryptoPaymentPanel";

/**
 * Server component: loads active crypto wallets, pre-renders QR SVGs, and
 * hands them to the interactive panel. Used by donate / checkout / fundraiser.
 * `methods` optionally filters which methods to show.
 */
export async function CryptoPay({ methods }: { methods?: string[] }) {
  const wallets = await prisma.cryptoWallet
    .findMany({
      where: { isActive: true, ...(methods ? { method: { in: methods } } : {}) },
      orderBy: { order: "asc" },
    })
    .catch(() => []);

  const views: WalletView[] = await Promise.all(
    wallets.map(async (w) => {
      // No address published yet: keep the method listed, but never render a
      // placeholder as something to pay to.
      const pending = isPlaceholderAddress(w.address);
      return {
        method: w.method,
        label: w.label,
        network: w.network,
        address: pending ? "" : w.address,
        memo: pending ? null : w.memo,
        qrSvg: pending ? "" : await addressQr(w.address),
        pending,
      };
    }),
  );

  if (!views.length)
    return (
      <div className="border border-dashed border-line-strong bg-surface-dim p-6 text-[15px] text-meta">
        No crypto wallets are configured yet.
      </div>
    );

  // Methods that can actually be paid to come first.
  views.sort((a, b) => Number(a.pending) - Number(b.pending));
  return <CryptoPaymentPanel wallets={views} />;
}
