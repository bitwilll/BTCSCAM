"use client";

import { useState } from "react";
import Link from "next/link";
import { checkWalletDomain, WALLET_SITES, type DomainVerdict } from "@/lib/official-wallets";

const TONE = {
  good: "border-safe bg-[#EAF4EE]",
  bad: "border-danger bg-danger-soft",
  warn: "border-warn-fg bg-warn",
} as const;

// Paste-a-link checker. Runs entirely in the browser against the chart on this page.
export function DomainChecker({ checkedOn }: { checkedOn: string }) {
  const [q, setQ] = useState("");
  const [verdict, setVerdict] = useState<DomainVerdict | null>(null);

  function run() {
    if (q.trim()) setVerdict(checkWalletDomain(q));
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2.5">
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setVerdict(null);
          }}
          onKeyDown={(e) => e.key === "Enter" && run()}
          placeholder="Paste a link or type an address"
          aria-label="Web address to check against the official list"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="min-w-0 border border-ink bg-white px-[18px] py-[15px] mono font-medium text-[16px] outline-ink"
          style={{ flex: "1 1 280px" }}
        />
        <button
          type="button"
          onClick={run}
          className="kicker cursor-pointer border border-ink bg-ink px-[26px] py-[15px] text-paper hover:bg-action-hover max-sm:w-full"
        >
          Check it
        </button>
      </div>
      <p className="mt-2.5 text-[14px] text-meta">
        The check runs in your browser. Nothing you paste is sent to us.
      </p>

      <div role="status" aria-live="polite">
        {verdict && <Result verdict={verdict} checkedOn={checkedOn} />}
      </div>
    </div>
  );
}

function Result({ verdict, checkedOn }: { verdict: DomainVerdict; checkedOn: string }) {
  if (verdict.state === "invalid") {
    return (
      <Panel tone="warn" label="Not an address" title="That does not look like a web address.">
        {"Paste the whole link, or type the part between https:// and the first slash, such as keyst.one."}
      </Panel>
    );
  }

  const disguise =
    "disguised" in verdict && verdict.disguised
      ? " It is also written with look-alike letters from another alphabet, a trick used to copy a real name."
      : "";

  if (verdict.state === "official") {
    const w = verdict.wallet;
    return (
      <Panel tone="good" label="Official" title={`${verdict.host} belongs to ${w.name}.`}>
        It matches <b className="mono font-semibold">{w.domain}</b>
        {` on our chart, checked ${checkedOn}. Even on the real site, never type your recovery phrase: no wallet maker asks for it on a web page.`}
      </Panel>
    );
  }

  if (verdict.state === "reported") {
    const real = verdict.wallet?.domain;
    return (
      <Panel tone="bad" label="Reported fake" title={`${verdict.host} is a reported fake.`}>
        {`It imitates ${verdict.fake.imitates}. `}
        {real && (
          <>
            {"The real address is "}
            <b className="mono font-semibold">{real}</b>
            {". "}
          </>
        )}
        {"Close the tab and enter nothing. "}
        <Link href={verdict.fake.href} className="font-bold underline underline-offset-4">
          Read our report
        </Link>
        .
      </Panel>
    );
  }

  if (verdict.state === "lookalike") {
    const w = verdict.wallet;
    return (
      <Panel tone="bad" label="Not official" title={`${verdict.host} is not an address of ${w.name}.`}>
        The official address is <b className="mono font-semibold">{w.domain}</b>
        {`.${disguise} If a message, a caller or an advert sent you here in ${w.name}'s name, it is a scam. Close the tab. If you typed a recovery phrase there, move your funds to a brand-new wallet now.`}
      </Panel>
    );
  }

  return (
    <Panel tone="warn" label="Not on the chart" title={`${verdict.host} is not on our chart.`}>
      {`We list ${WALLET_SITES.length} wallets, so a missing address is not proof of a fake, but nothing here vouches for it either.${disguise} Compare it letter by letter with the maker's address below, and do not type a recovery phrase into it.`}
    </Panel>
  );
}

function Panel({
  tone,
  label,
  title,
  children,
}: {
  tone: keyof typeof TONE;
  label: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`mt-5 border-l-[6px] px-5 py-4 ${TONE[tone]}`}>
      <div className="kicker text-ink">{label}</div>
      <div className="mt-1 font-display text-[21px] leading-[1.3] text-ink [overflow-wrap:anywhere]">
        {title}
      </div>
      <p className="mt-2 max-w-[68ch] text-[16px] leading-[1.6] text-ink [overflow-wrap:anywhere]">
        {children}
      </p>
    </div>
  );
}
