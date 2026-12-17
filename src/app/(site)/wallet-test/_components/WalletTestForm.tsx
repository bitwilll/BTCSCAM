"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { testWallet, type WalletTestResult } from "@/actions/wallet-test";
import { Button, ButtonLink, SeverityTag } from "@/components/ui";

const TEXT_LINK = "text-[14px] font-semibold text-accent hover:underline underline-offset-4";

export function WalletTestForm({ initialQuery = "" }: { initialQuery?: string }) {
  const [q, setQ] = useState(initialQuery);
  const [res, setRes] = useState<WalletTestResult | null>(null);
  const [pending, start] = useTransition();

  function run() {
    if (!q.trim()) return;
    start(async () => setRes(await testWallet(q)));
  }

  // Arriving from the home page's check bar (or any link with ?q=), run that check
  // straight away instead of asking for a second press.
  useEffect(() => {
    if (!initialQuery.trim()) return;
    start(async () => setRes(await testWallet(initialQuery)));
  }, [initialQuery]);

  return (
    <div>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="bc1q… · 0x… · T… · paste the full address"
          aria-label="Wallet address or domain to check"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="min-w-0 flex-1 h-14 px-4 border border-line-strong bg-card mono text-[16px] text-ink outline-none focus:border-ink placeholder:text-faint"
        />
        <Button type="submit" variant="primary" size="lg" disabled={pending} className="h-14 flex-none">
          {pending ? "Checking…" : "Test it"}
        </Button>
      </form>
      <p className="mt-2.5 text-[14px] text-meta">
        Paste public addresses only. We will never ask for a seed phrase.
      </p>

      {res?.state === "invalid" && (
        <div
          role="alert"
          className="mt-6 bg-warn px-5 py-4 text-[16px] leading-[1.5] font-medium text-warn-fg"
        >
          That does not look like a full address. Paste the whole string.
        </div>
      )}

      {res?.state === "flagged" && (
        <div role="alert" className="mt-6 border border-danger bg-danger-soft p-5 sm:p-6">
          <div className="kicker flex items-center gap-2 text-danger-soft-fg">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 20h16a2 2 0 0 0 1.73-2Z" />
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
            </svg>
            Flagged
          </div>
          <div className="mt-2 font-display text-[24px] leading-[1.2] text-ink">
            Do not send. This matches a tracked scam.
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 border border-rule bg-card p-4 sm:p-5">
            <div className="min-w-0 flex-1 basis-[240px]">
              <div className="font-display text-[20px] leading-[1.28] text-ink [overflow-wrap:anywhere]">
                {res.hit.name}
              </div>
              <div className="mt-1 text-[14px] text-meta capitalize">
                {res.hit.type.replace(/-/g, " ")} · {res.hit.status}
              </div>
            </div>
            <SeverityTag severity={res.hit.severity} />
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <ButtonLink href={`/database/${res.hit.slug}`} variant="ghost">
              Open the entry
            </ButtonLink>
            <ButtonLink href={`/report?scam=${encodeURIComponent(res.hit.name)}`} variant="quiet">
              Report a sighting
            </ButtonLink>
          </div>
        </div>
      )}

      {res?.state === "clean" && (
        <div role="status" className="mt-6 border border-safe bg-card p-5 sm:p-6">
          <div className="kicker flex items-center gap-2 text-safe">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 6 9 17l-5-5" />
            </svg>
            No match
          </div>
          <div className="mt-2 font-display text-[24px] leading-[1.2] text-ink">
            Nothing on record for this address or domain.
          </div>
          <p className="mt-2 max-w-[66ch] text-[16px] leading-[1.6] text-body-2">
            Clean is not a guarantee: new scam wallets appear hourly. Verify the full address
            character by character and send a test amount first.
          </p>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/alerts" className={TEXT_LINK}>
              Watch live alerts →
            </Link>
            <Link href="/database" className={TEXT_LINK}>
              Search the database →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
