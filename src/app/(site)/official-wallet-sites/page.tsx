import Link from "next/link";
import { PageHeader, SectionHeader } from "@/components/ui";
import { CHECKED_ON, REPORTED_FAKES, WALLET_SITES, type WalletSite } from "@/lib/official-wallets";
import { DomainChecker } from "./_components/DomainChecker";

export const metadata = {
  title: "Official Wallet Sites — The Real Address for Every Major Wallet",
  description:
    "The official web address for 45 hardware and software crypto wallets, each confirmed against the maker's own records. Check a link before you trust it.",
};

const checkedOn = new Date(`${CHECKED_ON}T00:00:00Z`).toLocaleDateString("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

// Four ways a fake address is put together. `real` / `fake` are split so the part
// that gives the fake away can be highlighted: [before, giveaway, after].
const TRICKS: {
  title: string;
  real: string;
  fake: [string, string, string];
  body: string;
  link?: { label: string; href: string };
}[] = [
  {
    title: "An extra word",
    real: "keyst.one",
    fake: ["keystone", "-wallet", ".com"],
    body: "A real case, reported to BTCSCAM in December 2026. Words such as wallet, support, secure, live and recovery are bolted on to sound official.",
    link: { label: "Read the report", href: REPORTED_FAKES[0].href },
  },
  {
    title: "A swapped character",
    real: "yourwallet.com",
    fake: ["yourwa", "11", "et.com"],
    body: "Digits standing in for letters, rn for m, or letters borrowed from another alphabet that look identical on screen.",
  },
  {
    title: "The real name at the wrong end",
    real: "yourwallet.com",
    fake: ["yourwallet.com.", "secure-check.net", ""],
    body: "The owner of an address is the name just before the final ending. Here that is secure-check.net. Everything to its left is decoration.",
  },
  {
    title: "A different ending",
    real: "yourwallet.com",
    fake: ["yourwallet", ".support", ""],
    body: "The same name with another ending, such as .co, .app, .help or .support. Anyone can register those. Only the ending on the chart is the maker's.",
  },
];

const HABITS: [string, string][] = [
  [
    "Type the address yourself.",
    "Or open it from a bookmark you saved after checking it here. Never arrive by a link in a text, an email, a direct message or an advert, and that includes the sponsored results at the top of a search.",
  ],
  [
    "Read the address bar before you read the page.",
    "A fake copies the real site's logo, layout and wording perfectly. The address is the one thing it cannot copy.",
  ],
  [
    "Your recovery phrase never goes into a website.",
    "Not the fake one, and not the real one. No wallet maker asks for it online, by phone or by email. It is entered only on the wallet itself, the device or the app, during a restore that you started.",
  ],
];

function Tick() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" className="flex-none">
      <circle cx="10" cy="10" r="10" fill="var(--safe-fill)" />
      <path d="M5.5 10.2l3 3.1 6-6.4" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Cross() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" className="flex-none">
      <circle cx="10" cy="10" r="10" fill="var(--danger-fill)" />
      <path d="M6.2 6.2l7.6 7.6m0-7.6l-7.6 7.6" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function Chart({ caption, rows }: { caption: string; rows: WalletSite[] }) {
  return (
    <table className="w-full border-collapse text-left text-[15px]">
      <caption className="sr-only">{caption}</caption>
      <thead className="max-sm:sr-only">
        <tr className="border-b border-ink">
          <th scope="col" className="kicker w-[24%] py-2.5 pr-4 text-meta">Wallet</th>
          <th scope="col" className="kicker w-[30%] py-2.5 pr-4 text-meta">Official address</th>
          <th scope="col" className="kicker py-2.5 pr-4 text-meta">Also theirs</th>
          <th scope="col" className="kicker py-2.5 text-meta max-md:hidden">Confirmed by</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((w) => (
          <tr key={w.name} className="border-b border-rule align-top max-sm:block max-sm:py-4">
            <th scope="row" className="py-4 pr-4 font-normal max-sm:block max-sm:p-0">
              <span className="font-display text-[18px] leading-[1.3] text-ink">{w.name}</span>
              {w.maker && <span className="block text-[14px] text-meta">by {w.maker}</span>}
            </th>
            <td className="py-4 pr-4 max-sm:mt-2 max-sm:block max-sm:p-0">
              <a
                href={`https://${w.domain}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 mono text-[17px] font-semibold text-safe-deep underline-offset-4 hover:underline [overflow-wrap:anywhere]"
              >
                <Tick />
                {w.domain}
              </a>
              {w.note && <span className="mt-1.5 block text-[14px] leading-[1.5] text-meta">{w.note}</span>}
            </td>
            <td className="py-4 pr-4 max-sm:mt-2 max-sm:block max-sm:p-0">
              {w.also?.length ? (
                <>
                  <span className="kicker mr-2 text-meta sm:hidden">Also theirs</span>
                  <span className="mono text-[14px] leading-[1.7] text-body-2 [overflow-wrap:anywhere]">
                    {w.also.join(" · ")}
                  </span>
                </>
              ) : (
                <span className="text-faint max-sm:hidden" aria-hidden="true">
                  —
                </span>
              )}
            </td>
            <td className="whitespace-nowrap py-4 text-[14px] text-meta max-md:hidden">
              {w.via === "github" ? "Maker's GitHub" : "App Store listing"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function OfficialWalletSitesPage() {
  const hardware = WALLET_SITES.filter((w) => w.kind === "hardware");
  const software = WALLET_SITES.filter((w) => w.kind === "software");
  const byName = new Map(WALLET_SITES.map((w) => [w.name, w]));

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="Reference"
        title="The real address for every major wallet"
        lede={`Fake wallet sites work by sitting one letter away from the real thing. This chart gives the official address for ${WALLET_SITES.length} hardware and software wallets, each one confirmed against the maker's own records. If the address in your browser is not on it, close the tab.`}
        aside={
          <div className="lg:text-right">
            <div className="text-[14px] text-meta">Last checked</div>
            <div className="mt-1 font-display text-[22px] leading-[1.2] text-ink">{checkedOn}</div>
          </div>
        }
      />

      {/* ── checker ── */}
      <section className="border border-rule bg-card p-6 sm:p-8" aria-labelledby="check-heading">
        <h2 id="check-heading" className="font-display text-[22px] sm:text-[24px] leading-[1.25] text-ink">
          Got a link? Check it before you trust it.
        </h2>
        <p className="mt-2 mb-5 max-w-[62ch] text-[16px] leading-[1.6] text-body-2">
          Paste the link from the text, email or advert. We compare the address it really opens
          with the chart below.
        </p>
        <div className="max-w-[820px]">
          <DomainChecker checkedOn={checkedOn} />
        </div>
      </section>

      {/* ── the chart ── */}
      <section className="mt-14" id="hardware">
        <SectionHeader title={`Hardware wallets · ${hardware.length}`} className="!mb-0" />
        <Chart caption="Official web addresses of hardware wallet makers" rows={hardware} />
      </section>

      <section className="mt-14" id="software">
        <SectionHeader title={`Software wallets · ${software.length}`} className="!mb-0" />
        <Chart caption="Official web addresses of software wallets" rows={software} />
      </section>

      {/* ── reported impostors ── */}
      <section className="mt-14" id="reported">
        <SectionHeader title="Reported impostors" />
        <p className="mb-5 max-w-[64ch] text-[16px] leading-[1.6] text-body-2">
          Addresses BTCSCAM has reported on. They are shown as text, never as links.
        </p>
        <div className="grid gap-4">
          {REPORTED_FAKES.map((f) => {
            const real = byName.get(f.imitates);
            return (
              <div
                key={f.domain}
                className="grid gap-px border border-rule bg-rule sm:grid-cols-2"
              >
                <div className="bg-card p-5 sm:p-6">
                  <div className="kicker text-danger">The fake</div>
                  <div className="mt-2.5 flex items-center gap-2.5 mono text-[18px] font-semibold text-danger [overflow-wrap:anywhere]">
                    <Cross />
                    {f.domain}
                  </div>
                  <p className="mt-2.5 text-[15px] leading-[1.55] text-body-2">
                    Imitates {f.imitates}. Reported {f.reported}.{" "}
                    <Link href={f.href} className="link">
                      Our report
                    </Link>
                  </p>
                </div>
                {real && (
                  <div className="bg-card p-5 sm:p-6">
                    <div className="kicker text-safe-deep">The real one</div>
                    <div className="mt-2.5 flex items-center gap-2.5 mono text-[18px] font-semibold text-safe-deep [overflow-wrap:anywhere]">
                      <Tick />
                      {real.domain}
                    </div>
                    {real.also && (
                      <p className="mt-2.5 mono text-[14px] leading-[1.6] text-body-2 [overflow-wrap:anywhere]">
                        {real.also.join(" · ")}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ── how fakes are built ── */}
      <section className="mt-14" id="tricks">
        <SectionHeader title="How a fake address is built" />
        <div className="grid gap-5 sm:grid-cols-2">
          {TRICKS.map((t, i) => (
            <div key={t.title} className="border border-rule bg-card p-6">
              <div className="kicker text-accent">Trick {i + 1}</div>
              <h3 className="mt-1.5 font-display text-[20px] leading-[1.3] text-ink">{t.title}</h3>
              <dl className="mt-4 grid gap-2.5">
                <div className="flex items-center gap-2.5">
                  <Tick />
                  <dt className="sr-only">Real</dt>
                  <dd className="mono text-[16px] font-semibold text-safe-deep [overflow-wrap:anywhere]">{t.real}</dd>
                </div>
                <div className="flex items-center gap-2.5">
                  <Cross />
                  <dt className="sr-only">Fake</dt>
                  <dd className="mono text-[16px] font-semibold text-ink [overflow-wrap:anywhere]">
                    {t.fake[0]}
                    <mark className="bg-danger-soft px-0.5 text-danger-soft-fg">{t.fake[1]}</mark>
                    {t.fake[2]}
                  </dd>
                </div>
              </dl>
              <p className="mt-4 text-[15px] leading-[1.6] text-body-2">
                {t.body}
                {t.link && (
                  <>
                    {" "}
                    <Link href={t.link.href} className="link">
                      {t.link.label}
                    </Link>
                    .
                  </>
                )}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[14px] text-meta">
          Trick 1 is a real case. Tricks 2 to 4 use a made-up name, yourwallet, to show the pattern.
        </p>
      </section>

      {/* ── habits ── */}
      <section className="mt-16 bg-dark px-6 py-10 sm:px-12 sm:py-12" id="habits" aria-labelledby="habits-heading">
        <h2
          id="habits-heading"
          className="font-display text-paper"
          style={{ fontSize: "clamp(24px,3vw,32px)", lineHeight: 1.15 }}
        >
          Three habits that beat every fake site
        </h2>
        <ol className="mt-8 grid gap-x-10 gap-y-8 md:grid-cols-3">
          {HABITS.map(([title, body], i) => (
            <li key={title}>
              <span className="kicker text-brand">Habit {i + 1}</span>
              <div className="mt-2 font-display text-[20px] leading-[1.3] text-paper">{title}</div>
              <p className="mt-2 text-[15px] leading-[1.6] text-ticker">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ── method ── */}
      <section className="mt-16 max-w-[720px]" id="method">
        <SectionHeader title="How we checked" />
        <div className="grid gap-4 text-[16px] leading-[1.65] text-body-2">
          <p>
            {`Every address was checked on ${checkedOn} against two independent signals. The site had to answer at that address, and the maker's own GitHub organisation or App Store developer listing had to name the same address as its website. Addresses we could not confirm both ways were left off.`}
          </p>
          <p>
            {`The chart covers ${WALLET_SITES.length} wallets. One that is missing is not a fake; it only means we have not confirmed it. Makers do change addresses, so if you spot one that has moved, `}
            <Link href="/report" className="link">
              tell us
            </Link>
            .
          </p>
          <p>
            {"Being listed confirms a wallet's address, not its quality. This page is not a review or an endorsement."}
          </p>
        </div>
      </section>
    </div>
  );
}
