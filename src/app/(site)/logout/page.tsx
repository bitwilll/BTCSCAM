import type { Metadata } from "next";
import Link from "next/link";
import { logoutAction } from "@/actions/auth";
import { Button } from "@/components/ui";

export const metadata: Metadata = {
  title: "Log Out",
  description: "Sign out of your BTCSCAM.COM account.",
};

export default function LogoutPage() {
  return (
    <div className="page py-14 lg:py-20 fade-up">
      <div className="mx-auto max-w-[440px]">
        <div className="border border-rule bg-card p-7 sm:p-9">
          <div className="kicker text-accent">Your account</div>
          <h1 className="mt-2 font-display text-[30px] text-ink">Log out of BTCSCAM.COM?</h1>
          <p className="mt-3 text-[16px] leading-[1.6] text-body-2">
            You can sign back in any time. Everything you saved stays on your desk.
          </p>
          <form action={logoutAction} className="mt-6">
            <Button type="submit" variant="primary" size="lg" full>
              Log out
            </Button>
          </form>
          <p className="mt-5 text-[14px]">
            <Link href="/desk" className="font-semibold text-accent hover:underline underline-offset-4">
              Cancel and go back to my desk
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
