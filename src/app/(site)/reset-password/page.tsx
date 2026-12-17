import type { Metadata } from "next";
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
    <div className="page py-14 lg:py-20 fade-up">
      <div className="mx-auto max-w-[440px]">
        <div className="border border-rule bg-card p-7 sm:p-9">
          <div className="kicker text-accent">Account recovery</div>
          <h1 className="mt-2 font-display text-[30px] text-ink">Choose a new password</h1>
          <ResetForm minLength={PASSWORD_MIN} />
        </div>
      </div>
    </div>
  );
}
