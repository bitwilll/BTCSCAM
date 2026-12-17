import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { ConsultationForm } from "./_components/ConsultationForm";

export const metadata: Metadata = {
  title: "Scam Consultation",
  description:
    "Ask before you send. Free community-desk answers or a private expert session — scam-or-fame analysis before it costs anything.",
};

const NEXT_STEPS: { title: string; body: string }[] = [
  {
    title: "Send your question",
    body: "Tell us about the project, the promise, and what worries you.",
  },
  {
    title: "Get a reply by email",
    body: "Community-desk answers arrive within 72 hours. Expert sessions are booked inside 24.",
  },
  {
    title: "Read the teardown",
    body: "An expert session comes with a written teardown within 24 hours.",
  },
];

export default function ConsultationPage() {
  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="Get help"
        title="Ask before you send"
        lede="Getting involved with a new crypto project, or already in one that feels off? A BTC scam expert tears it down with you: scam-or-fame analysis before it costs anything."
      />

      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <ConsultationForm />
        </div>

        <aside className="flex flex-col gap-6">
          <div className="border border-rule bg-card p-6">
            <h2 className="kicker text-accent">What happens next</h2>
            <ol className="mt-4 flex flex-col gap-4">
              {NEXT_STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-3.5">
                  <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-ink text-[13px] font-bold text-paper">
                    {i + 1}
                  </span>
                  <div>
                    <div className="text-[15px] font-semibold text-ink">{s.title}</div>
                    <p className="mt-0.5 text-[14px] leading-[1.5] text-body-2">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="bg-warn p-6 text-warn-fg">
            <h2 className="kicker">We never ask for seeds, keys or remote access</h2>
            <p className="mt-2 text-[15px] leading-[1.6]">Anyone who does is the scam.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
