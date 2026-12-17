"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { verifyScam } from "@/actions/engagement";
import { num } from "@/lib/format";

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 px-4 py-2 text-[15px] font-semibold border hover:no-underline";

// Community verdict: "I can confirm" (wired to verifyScam) and "Dispute" (opens the report form).
export function VerdictButtons({
  scamId,
  slug,
  initialCount,
  initialVerified = false,
}: {
  scamId: string;
  slug: string;
  initialCount: number;
  initialVerified?: boolean;
}) {
  const [count, setCount] = useState(initialCount);
  const [verified, setVerified] = useState(initialVerified);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() =>
            start(async () => {
              setErr(null);
              const r = await verifyScam(scamId);
              if (r.ok) {
                setVerified(true);
                setCount((c) => c + 1);
              } else setErr(r.error ?? "Error");
            })
          }
          disabled={pending || verified}
          className={`${BTN} cursor-pointer disabled:cursor-not-allowed ${
            verified
              ? "bg-safe text-white border-safe"
              : "bg-transparent text-safe border-safe hover:bg-safe hover:text-white disabled:opacity-60"
          }`}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
          {verified ? "Confirmed" : "I can confirm"} · {num(count)}
        </button>
        <Link
          href={`/report?scam=${slug}`}
          className={`${BTN} bg-transparent text-body-2 border-rule hover:border-ink hover:text-ink`}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
          Dispute
        </Link>
      </div>
      {err && <span className="text-[14px] text-danger">{err}</span>}
    </div>
  );
}
