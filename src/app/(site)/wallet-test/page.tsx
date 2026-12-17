import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { WalletTestForm } from "./_components/WalletTestForm";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Wallet Test — Check Before You Send",
  description:
    "Paste any wallet address and match it against every cluster linked to the community scam database. One second, free, no signup.",
};

const BULLETS = [
  "The address is compared with every wallet linked to a tracked entry in the scam database.",
  "A lookalike address in your history? That is address poisoning.",
  "Seen a flagged address in the wild? File a sighting: it sharpens the record for everyone.",
];

export default async function WalletTestPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="Check before you send"
        title="Test any wallet address"
        lede="Paste an address before you send. We match it against every wallet linked to the scam database. One second, free, no signup."
      />

      <div className="grid gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <WalletTestForm initialQuery={sp.q ?? ""} />

          <p className="mt-8 border-t border-rule pt-5 text-[16px] leading-[1.6] text-body-2">
            Checking a website instead of a wallet address?{" "}
            <Link href="/official-wallet-sites" className="link">
              See the official address for every major wallet
            </Link>
            .
          </p>
        </div>

        <aside className="min-w-0">
          <div className="border border-rule bg-card p-6">
            <h2 className="kicker text-accent">How the check works</h2>
            <ul className="mt-4 flex flex-col gap-3.5">
              {BULLETS.map((b, i) => (
                <li key={i} className="flex gap-3 text-[15px] leading-[1.55] text-body-2">
                  <span className="mt-[9px] h-1.5 w-1.5 flex-none bg-brand" aria-hidden="true" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
