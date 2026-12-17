"use client";

import { useActionState, useState, type ReactNode } from "react";
import { submitReport, type ReportState } from "@/actions/reports";
import { Button, SectionHeader } from "@/components/ui";
import { SCAM_TYPES } from "@/lib/constants";

// Field recipe shared by every form on the site.
const FIELD =
  "w-full px-3.5 border border-line-strong bg-card text-[16px] text-ink placeholder:text-faint outline-none focus:border-ink";
const INPUT = `${FIELD} h-12`;
const TEXTAREA = `${FIELD} py-3 leading-[1.55] resize-y`;
const HELP = "mt-1.5 text-[13px] text-meta";

type ScamType = (typeof SCAM_TYPES)[number];

const TYPE_META: Record<ScamType, { title: string; desc: string }> = {
  ponzi: { title: "Ponzi / yield program", desc: "Guaranteed returns, referral trees" },
  impersonation: { title: "Impersonation", desc: "Fake support, fake brands, deepfakes" },
  drainer: { title: "Wallet drainer", desc: "Malicious approvals, fake mints" },
  giveaway: { title: "Fake giveaway", desc: "Send one, get two back — never" },
  phishing: { title: "Phishing", desc: "Clone sites, fake airdrops" },
  "pig-butchering": { title: "Pig butchering", desc: "Long-con romance into trading apps" },
  "rug-pull": { title: "Rug pull", desc: "Token or NFT exit" },
  recovery: { title: "Recovery scam", desc: "“We'll get your funds back”" },
  other: { title: "Other", desc: "Everything else" },
};

const SEVERITY_OPTIONS = ["CRITICAL", "HIGH", "MEDIUM"] as const;
const SEVERITY_LABEL: Record<(typeof SEVERITY_OPTIONS)[number], string> = {
  CRITICAL: "Critical",
  HIGH: "High",
  MEDIUM: "Medium",
};

// "Unknown" submits empty so the action stores null.
const CHAINS = ["Bitcoin", "Ethereum / EVM", "Solana", "TRON", "Multi-chain"] as const;

function FieldLabel({ children }: { children: ReactNode }) {
  return <span className="mb-1.5 block text-[14px] font-medium text-ink">{children}</span>;
}

export function ReportForm({
  initialScamName = "",
  loggedIn = false,
  userName,
  userEmail,
}: {
  initialScamName?: string;
  loggedIn?: boolean;
  userName?: string;
  userEmail?: string;
}) {
  const [state, action, pending] = useActionState<ReportState, FormData>(submitReport, null);
  const [category, setCategory] = useState<ScamType>("other");
  const [severity, setSeverity] = useState<(typeof SEVERITY_OPTIONS)[number]>("MEDIUM");

  return (
    <form action={action} className="flex flex-col gap-10">
      <div className="flex flex-col gap-4">
        {/* Reporter status */}
        {loggedIn ? (
          <div className="border border-rule bg-surface-dim p-4">
            <div className="kicker text-meta">Filing as</div>
            <p className="mt-1 text-[16px] text-ink">
              <span className="font-semibold">{userName ?? "Watchman"}</span>
              {userEmail && <span className="text-meta"> · {userEmail}</span>}
            </p>
            <p className="mt-0.5 text-[14px] text-meta">
              This report is attached to your desk so you can track the case.
            </p>
          </div>
        ) : (
          <div className="border border-rule bg-surface-dim p-4">
            <div className="kicker text-meta">Anonymous filing</div>
            <p className="mt-1 text-[15px] leading-[1.55] text-body-2">
              You are not signed in. Leave an email below so triage can follow up. It is never
              published.
            </p>
          </div>
        )}

        {state?.error && (
          <div
            role="alert"
            className="border border-danger bg-danger-soft px-4 py-3 text-[15px] font-medium text-danger-soft-fg"
          >
            {state.error}
          </div>
        )}
      </div>

      {/* ── 1 · The scam ── */}
      <section>
        <SectionHeader title="1. What kind of scam is this?" />
        <input type="hidden" name="category" value={category} />
        <div className="grid gap-3 sm:grid-cols-2">
          {SCAM_TYPES.map((t) => {
            const active = category === t;
            return (
              <button
                key={t}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(t)}
                className={`flex cursor-pointer items-start gap-3 border p-4 text-left ${
                  active ? "border-ink bg-surface-dim" : "border-rule bg-card hover:border-ink"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`mt-[3px] grid h-4 w-4 flex-none place-items-center rounded-full border ${
                    active ? "border-ink" : "border-line-strong"
                  }`}
                >
                  {active && <span className="h-2 w-2 rounded-full bg-ink" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-[16px] font-semibold leading-[1.3] text-ink">
                    {TYPE_META[t].title}
                  </span>
                  <span className="mt-1 block text-[14px] leading-[1.45] text-meta">
                    {TYPE_META[t].desc}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-6">
          <FieldLabel>How severe, in your view?</FieldLabel>
          <input type="hidden" name="severity" value={severity} />
          <div className="flex flex-wrap gap-2">
            {SEVERITY_OPTIONS.map((sv) => {
              const active = severity === sv;
              return (
                <button
                  key={sv}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSeverity(sv)}
                  className={`inline-flex min-h-10 cursor-pointer items-center border px-4 py-1.5 text-[15px] font-medium ${
                    active
                      ? "border-ink bg-ink text-paper"
                      : "border-rule bg-card text-body-2 hover:border-ink hover:text-ink"
                  }`}
                >
                  {SEVERITY_LABEL[sv]}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 2 · Details ── */}
      <section>
        <SectionHeader title="2. The details" />
        <div className="flex flex-col gap-5">
          <label className="block">
            <FieldLabel>Name of the scam or entity *</FieldLabel>
            <input
              name="scamName"
              required
              defaultValue={initialScamName}
              placeholder="e.g. QuantumYield AI"
              autoComplete="off"
              className={INPUT}
            />
          </label>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block min-w-0">
              <FieldLabel>URL or handle</FieldLabel>
              <input
                name="url"
                inputMode="url"
                placeholder="domain.xyz or @handle"
                autoComplete="off"
                className={INPUT}
              />
            </label>
            <label className="block min-w-0">
              <FieldLabel>Chain</FieldLabel>
              <select name="chain" defaultValue="" className={INPUT}>
                {CHAINS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="">Unknown</option>
              </select>
            </label>
          </div>

          <label className="block">
            <FieldLabel>Wallet addresses, if known</FieldLabel>
            <textarea
              name="walletAddresses"
              rows={2}
              placeholder={"bc1q…\n0x…"}
              className={`${TEXTAREA} mono text-[15px]`}
            />
            <p className={HELP}>One per line. Public addresses only.</p>
          </label>

          <label className="block sm:max-w-[260px]">
            <FieldLabel>Amount lost (USD)</FieldLabel>
            <input
              name="amountLostUsd"
              inputMode="decimal"
              placeholder="e.g. 12500"
              autoComplete="off"
              className={INPUT}
            />
          </label>

          <label className="block">
            <FieldLabel>What happened? *</FieldLabel>
            <textarea
              name="description"
              required
              minLength={20}
              rows={6}
              placeholder="Timeline, amounts, promises made, where you found them."
              className={TEXTAREA}
            />
            <p className={HELP}>Facts over feelings. Moderators verify every line.</p>
          </label>

          <label className="block">
            <FieldLabel>Evidence links</FieldLabel>
            <textarea
              name="evidenceUrls"
              rows={3}
              placeholder="https://etherscan.io/tx/…"
              className={TEXTAREA}
            />
            <p className={HELP}>Transactions, chat logs, screenshots. One link per line.</p>
          </label>
        </div>
      </section>

      {/* ── 3 · Contact and submit ── */}
      <section>
        <SectionHeader title={loggedIn ? "3. Review and submit" : "3. How we reach you"} />
        {!loggedIn && (
          <label className="mb-5 block">
            <FieldLabel>Contact email, for case updates *</FieldLabel>
            <input
              name="reporterEmail"
              type="email"
              required
              placeholder="you@example.com"
              autoComplete="email"
              inputMode="email"
              className={INPUT}
            />
            <p className={HELP}>Never published.</p>
          </label>
        )}

        <p className="max-w-[60ch] text-[14px] leading-[1.6] text-meta">
          By submitting you confirm the report is truthful to your knowledge. False reports lower
          your trust score and may be removed.
        </p>

        <div className="mt-5">
          <Button type="submit" variant="primary" size="lg" disabled={pending}>
            {pending ? "Filing case…" : "Submit report"}
          </Button>
        </div>
      </section>
    </form>
  );
}
