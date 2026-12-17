"use client";

import { useActionState, useState } from "react";
import { requestConsultation, type ServiceState } from "@/actions/services";
import { Button, SectionHeader } from "@/components/ui";
import { CONSULT_TOPICS } from "@/lib/constants";

const TOPIC_LABELS: Record<string, string> = {
  "victim-support": "Victim support: I was just scammed",
  "recovery-guidance": "Recovery guidance: tracing and reporting",
  "business-security": "Business security: protect a project or treasury",
  press: "Press & research inquiry",
  legal: "Legal orientation",
  other: "Something else",
};

const URGENCIES: { value: string; label: string }[] = [
  { value: "low", label: "Low: general question" },
  { value: "normal", label: "Normal: within a few days" },
  { value: "high", label: "High: this week" },
  { value: "critical", label: "Critical: funds moving right now" },
];

const PLANS = [
  {
    id: "FREE",
    name: "Community desk",
    price: "$0",
    points: [
      "Answer by email within 72h",
      "Handled by verified watchmen",
      "Thread published so others learn too",
    ],
  },
  {
    id: "PAID",
    name: "Expert session",
    price: "$149",
    points: [
      "60-min live video with a scam analyst",
      "Written teardown in 24h",
      "Fully private",
      "Proceeds fund the free desk",
    ],
  },
] as const;

const LABEL = "mb-1.5 block text-[14px] font-medium text-ink";
const FIELD =
  "w-full px-3.5 border border-line-strong bg-card text-[16px] text-ink placeholder:text-faint outline-none focus:border-ink";
const INPUT = `${FIELD} h-12`;

export function ConsultationForm() {
  const [state, action, pending] = useActionState<ServiceState, FormData>(requestConsultation, null);
  const [plan, setPlan] = useState<"FREE" | "PAID">("PAID");

  return (
    <form action={action} className="flex flex-col gap-10">
      {/* ── Plan ── */}
      <section>
        <SectionHeader title="1. Choose a desk" />
        <div className="grid gap-3 sm:grid-cols-2">
          {PLANS.map((p) => {
            const active = plan === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPlan(p.id)}
                aria-pressed={active}
                className={`cursor-pointer border p-5 text-left ${
                  active ? "border-ink bg-surface-dim" : "border-rule bg-card hover:border-ink"
                }`}
              >
                <span className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className={`grid h-4 w-4 flex-none place-items-center rounded-full border ${
                      active ? "border-ink" : "border-line-strong"
                    }`}
                  >
                    {active && <span className="h-2 w-2 rounded-full bg-ink" />}
                  </span>
                  <span className="min-w-0 flex-1 font-display text-[19px] leading-[1.25] text-ink">
                    {p.name}
                  </span>
                  <span className="font-display text-[22px] leading-none text-ink">{p.price}</span>
                </span>
                <span className="mt-3.5 flex flex-col gap-1.5">
                  {p.points.map((point) => (
                    <span key={point} className="flex gap-2.5 text-[14px] leading-[1.45] text-body-2">
                      <span className="mt-[7px] h-1.5 w-1.5 flex-none bg-brand" aria-hidden="true" />
                      <span>{point}</span>
                    </span>
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ── Intake fields ── */}
      <section>
        <SectionHeader title="2. Tell us what is going on" />
        <div className="flex flex-col gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className={LABEL}>Your name *</span>
              <input
                name="name"
                required
                autoComplete="name"
                placeholder="Name or handle"
                className={INPUT}
              />
            </label>
            <label className="block">
              <span className={LABEL}>Email *</span>
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                className={INPUT}
              />
            </label>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className={LABEL}>Track</span>
              <select name="topic" defaultValue="victim-support" className={INPUT}>
                {CONSULT_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {TOPIC_LABELS[t] ?? t}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={LABEL}>Urgency</span>
              <select name="urgency" defaultValue="normal" className={INPUT}>
                {URGENCIES.map((u) => (
                  <option key={u.value} value={u.value}>
                    {u.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className={LABEL}>The project, the promise, and what worries you *</span>
            <textarea
              name="message"
              rows={6}
              required
              minLength={10}
              maxLength={4000}
              placeholder="Links, the pitch you were given, yields promised, who approached you…"
              className={`${FIELD} py-3 leading-[1.55] resize-y`}
            />
          </label>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className={LABEL}>Wallet or platform involved (optional)</span>
              <input
                name="walletInvolved"
                placeholder="Exchange name, URL, or address"
                className={INPUT}
              />
            </label>
            <label className="block">
              <span className={LABEL}>Amount at stake in USD (optional)</span>
              <input
                name="amountUsd"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                placeholder="12000"
                className={INPUT}
              />
            </label>
          </div>
        </div>

        {state && !state.ok && state.error && (
          <p role="alert" className="mt-5 text-[14px] text-danger">
            {state.error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Button type="submit" variant="primary" size="lg" disabled={pending}>
            {pending ? "Sending securely…" : "Request consultation"}
          </Button>
          <span className="text-[13px] text-meta">
            We never ask for seeds, keys or remote access.
          </span>
        </div>
      </section>
    </form>
  );
}
