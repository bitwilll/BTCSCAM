import type { Metadata } from "next";
import { Container } from "@/components/ui";
import { PASSWORD_MIN } from "@/lib/passwords";
import { ResetForm } from "./_components/ResetForm";

// Where a password-reset link leads. The token rides in the address fragment (after
// the #), which browsers never send to the server, so it stays out of request logs.

export const metadata: Metadata = {
  title: "Choose a New Password",
  description: "Set a new password for your BTCSCAM.COM account.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return (
    <Container className="py-16 max-w-md fade-up">
      <div className="border border-ink bg-paper p-8">
        <div className="kicker text-meta">Account recovery</div>
        <h1 className="mt-2 font-display text-[32px] leading-[1.15] text-ink">
          Choose a new password
        </h1>
        <ResetForm minLength={PASSWORD_MIN} />
      </div>
    </Container>
  );
}
