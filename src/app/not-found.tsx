import type { Metadata } from "next";
import Link from "next/link";
import SiteLayout from "./(site)/layout";
import { WalletCheckBar } from "./(site)/_components/WalletCheckBar";
import { Container, Kicker, ButtonLink } from "@/components/ui";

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
      <Container className="py-16 lg:py-24 fade-up">
        <div className="max-w-2xl">
          <Kicker color="red">Error 404</Kicker>
          <h1
            className="font-display text-ink mt-3"
            style={{ fontSize: "clamp(44px,7vw,84px)", lineHeight: 1.05, textWrap: "balance" }}
          >
            Page not found
          </h1>
          <div className="border-t border-ink mt-6 pt-6">
            <p className="text-[18px] leading-[1.6] text-body-2" style={{ textWrap: "pretty" }}>
              There is no page at this address. The link you followed may be out of date, or the
              address may have been typed incorrectly.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/" variant="primary" size="md">
              Back to the front page
            </ButtonLink>
            <ButtonLink href="/database" variant="ghost" size="md">
              Search the scam database
            </ButtonLink>
          </div>
        </div>

        <div className="mt-14 max-w-[820px]">
          <div className="flex items-center gap-[18px]">
            <span className="kicker text-ink">Or try one of these</span>
            <div className="flex-1 border-t border-ink" />
          </div>
          <ul className="grid sm:grid-cols-2 sm:gap-x-10">
            {PLACES.map((p) => (
              <li key={p.href} className="border-b border-rule">
                <Link href={p.href} className="group flex items-baseline gap-3 py-[18px]">
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-[18px] text-ink group-hover:text-accent">
                      {p.label}
                    </span>
                    <span className="mt-1 block text-[16px] leading-[1.5] text-meta">{p.note}</span>
                  </span>
                  <span
                    className="shrink-0 text-[16px] font-bold text-meta group-hover:text-accent"
                    aria-hidden="true"
                  >
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-10">
            <WalletCheckBar />
          </div>

          <p
            className="mt-8 border-l-2 border-danger pl-4 text-[16px] leading-[1.6] text-body-2"
            style={{ textWrap: "pretty" }}
          >
            <strong className="text-ink">Did a text, email or direct message send you here?</strong>{" "}
            Check that the address bar reads btcscam.com, and never type a recovery phrase into any
            website, this one included.
          </p>
        </div>
      </Container>
    </SiteLayout>
  );
}
