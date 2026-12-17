import type { Metadata } from "next";
import Link from "next/link";
import SiteLayout from "./(site)/layout";
import { WalletCheckBar } from "./(site)/_components/WalletCheckBar";
import { PageHeader, SectionHeader, ButtonLink } from "@/components/ui";

// The site's 404. Next.js renders this file for any address that matches no route, and
// for every notFound() call (an article, database entry or product that does not exist).
// It sits directly under the root layout, outside the (site) group, so it wraps itself
// in the site layout to get the ticker, masthead, navigation and footer.

export const metadata: Metadata = {
  title: "404 — Page Not Found",
  description: "There is no page at this address on BTCSCAM.COM.",
  // Next.js adds its own noindex to a 404; this keeps the site-wide "index" tag from
  // sitting next to it and contradicting it.
  robots: { index: false, follow: true },
};

const PLACES = [
  { href: "/news", label: "Latest news", note: "New scams and incidents, as we report them." },
  { href: "/alerts", label: "Scam alerts", note: "What is dangerous right now." },
  {
    href: "/official-wallet-sites",
    label: "Official wallet sites",
    note: "The real web address of each wallet provider.",
  },
  { href: "/report", label: "Report a scam", note: "Tell us what you have seen." },
];

export default function NotFound() {
  return (
    <SiteLayout>
      <div className="page py-10 lg:py-14 fade-up">
        <PageHeader
          kicker="Error 404"
          title="Page not found"
          lede="There is no page at this address. The link you followed may be out of date, or the address may have been typed incorrectly."
        >
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/" variant="primary" size="md">
              Back to the front page
            </ButtonLink>
            <ButtonLink href="/database" variant="ghost" size="md">
              Search the scam database
            </ButtonLink>
          </div>
        </PageHeader>

        <section aria-label="Other places to go">
          <SectionHeader title="Or try one of these" />
          <ul className="grid gap-px border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-4">
            {PLACES.map((p) => (
              <li key={p.href} className="flex bg-card">
                <Link href={p.href} className="group flex-1 p-6 hover:bg-surface-dim hover:no-underline">
                  <span className="block font-display text-[20px] leading-[1.25] text-ink">{p.label}</span>
                  <span className="mt-2 block text-[15px] leading-[1.55] text-body-2">{p.note}</span>
                  <span
                    className="mt-4 block text-[14px] font-semibold text-accent group-hover:underline underline-offset-4"
                    aria-hidden="true"
                  >
                    Open →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-14 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-start">
          <section className="border border-rule bg-card p-6" aria-label="Check a wallet address or domain">
            <div className="font-display text-[20px] leading-[1.25] text-ink">Check before you send</div>
            <p className="mt-2 mb-5 text-[15px] leading-[1.55] text-body-2">
              Paste a wallet address or a website to look it up.
            </p>
            <WalletCheckBar />
          </section>

          <p
            className="border border-rule border-l-2 border-l-danger bg-card p-6 text-[15px] leading-[1.6] text-body-2"
            style={{ textWrap: "pretty" }}
          >
            <strong className="block mb-1.5 text-[16px] font-semibold text-ink">
              Did a text, email or direct message send you here?
            </strong>
            Check that the address bar reads btcscam.com, and never type a recovery phrase into any
            website, this one included.
          </p>
        </div>
      </div>
    </SiteLayout>
  );
}
