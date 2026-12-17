import Link from "next/link";
import { Wordmark } from "./Wordmark";
import { FOOTER_META, FOOTER_NAV } from "@/lib/nav";
import { NewsletterSignup } from "@/components/content/NewsletterSignup";

// Footer: near-black in both themes. What we are, the newsletter, every section, then
// the three promises the site is held to.
const PLEDGES = [
  ["Independent", "Reader-funded. No token, no presale, no roadmap."],
  ["Verified", "Every database entry passes two rounds of community verification."],
  ["Never asks for keys", "We will never ask for a seed phrase, a password or a payment to recover funds."],
];

export async function Footer() {
  return (
    <footer className="bg-dark text-ticker mt-24 border-t-[3px] border-brand">
      <div className="page pt-14 pb-10">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-16">
          <div>
            <Wordmark size="lg" withCom onDark />
            <p className="mt-4 max-w-[46ch] text-[16px] leading-[1.6] text-ticker">
              Community-verified crypto-scam intelligence. We expose scams, verify reports and
              keep the record, so the next person can check before they send.
            </p>
          </div>
          <div>
            <div className="kicker text-paper">The Rug Report</div>
            <p className="mt-2 text-[15px] leading-[1.55] text-ticker">
              Every scam that mattered this week, each Sunday. Free.
            </p>
            <div className="mt-3.5 max-w-[440px]">
              <NewsletterSignup list="rug-report" variant="dark" />
            </div>
          </div>
        </div>

        <nav
          aria-label="Footer"
          className="mt-12 grid grid-cols-2 gap-x-6 gap-y-9 border-t border-dark-line pt-10 sm:grid-cols-3 lg:grid-cols-5"
        >
          {FOOTER_NAV.map((col) => (
            <div key={col.heading} className="min-w-0">
              <div className="kicker text-faint">{col.heading}</div>
              <ul className="mt-3 flex flex-col gap-0.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="inline-block py-1.5 text-[15px] text-ticker hover:text-paper hover:underline underline-offset-4"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="mt-12 grid gap-6 border-t border-dark-line pt-8 sm:grid-cols-3">
          {PLEDGES.map(([title, text]) => (
            <div key={title} className="flex gap-3">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="mt-0.5 flex-none text-brand"
              >
                <path d="M12 3 5 6v6c0 4.2 2.9 7.4 7 9 4.1-1.6 7-4.8 7-9V6l-7-3Z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <div>
                <div className="text-[15px] font-semibold text-paper">{title}</div>
                <p className="mt-1 text-[14px] leading-[1.5] text-ticker">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-dark-line">
        <div className="page flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-5 text-[13px] text-faint">
          <span>© 2023–{new Date().getFullYear()} BTCSCAM.COM · Not financial advice · Verify everything</span>
          <span className="flex flex-wrap gap-x-5">
            {FOOTER_META.map((l) => (
              <Link key={l.href} href={l.href} className="py-1 hover:text-paper hover:underline underline-offset-4">
                {l.label}
              </Link>
            ))}
          </span>
        </div>
      </div>
    </footer>
  );
}
