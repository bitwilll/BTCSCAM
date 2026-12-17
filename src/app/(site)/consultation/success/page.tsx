import Link from "next/link";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui";

export const metadata: Metadata = {
  title: "Request Received",
  description: "Your confidential consultation request has been received.",
};

const WHILE_YOU_WAIT = [
  "Stop all contact with the scammer. Do not send more to 'unlock' funds.",
  "Screenshot everything: chats, transactions, URLs, and profiles.",
  "Do not pay anyone promising guaranteed recovery. That's a second scam.",
  "If a card or bank was involved, contact them now to flag the transaction.",
];

export default function ConsultationSuccessPage() {
  return (
    <div className="page py-14 lg:py-20 fade-up">
      <div className="mx-auto max-w-[560px] text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-safe-soft text-safe">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M5 12.5l4.5 4.5L19 7.5"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <div className="kicker mt-5 text-safe">Request received</div>
        <h1
          className="mt-2 font-display text-ink"
          style={{ fontSize: "clamp(30px,4vw,42px)", lineHeight: 1.12, textWrap: "balance" }}
        >
          A skeptic is on it.
        </h1>
        <p className="mt-3 text-[17px] leading-[1.6] text-body-2">
          A reply lands by email: community-desk answers within 72 hours, expert sessions booked
          inside 24. Everything you shared stays private to the desk.
        </p>

        <div className="mt-8 border border-rule bg-card p-6 text-left">
          <h2 className="kicker text-accent">While you wait</h2>
          <ul className="mt-4 flex flex-col gap-3">
            {WHILE_YOU_WAIT.map((tip) => (
              <li key={tip} className="flex gap-3 text-[15px] leading-[1.5] text-body-2">
                <span className="mt-[8px] h-1.5 w-1.5 flex-none bg-brand" aria-hidden="true" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex justify-center">
          <ButtonLink href="/database" variant="primary" size="lg">
            Browse the scam database
          </ButtonLink>
        </div>
        <div className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[14px] font-semibold">
          <Link href="/report" className="text-accent hover:underline underline-offset-4">
            File a scam report →
          </Link>
          <Link href="/consultation" className="text-accent hover:underline underline-offset-4">
            Ask another question →
          </Link>
        </div>

        <p className="mt-10 text-[13px] leading-[1.55] text-meta">
          In immediate danger or being extorted? Contact local law enforcement first. We provide
          guidance, not emergency services.
        </p>
      </div>
    </div>
  );
}
