import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = {
  title: "403 — Access Restricted",
  description: "You don't have the privileges required to view this area of BTCSCAM.COM.",
};

export default function ForbiddenPage() {
  return (
    <div className="page py-14 lg:py-20 fade-up">
      <div className="mx-auto max-w-[440px]">
        <div className="border border-rule bg-card p-7 sm:p-9">
          <div className="kicker text-danger">Error 403</div>
          <h1 className="mt-2 font-display text-[30px] text-ink">Access restricted</h1>
          <p className="mt-3 text-[16px] leading-[1.6] text-body-2" style={{ textWrap: "pretty" }}>
            You&rsquo;re signed in, but your account doesn&rsquo;t carry the privileges required to
            open this area. Staff consoles, moderation tools and admin panels are limited to
            specific roles.
          </p>
          <p className="mt-3 text-[14px] leading-[1.6] text-meta" style={{ textWrap: "pretty" }}>
            If you believe this is a mistake, contact a manager or administrator to review your role
            and privileges.
          </p>
          <ButtonLink href="/" variant="primary" size="lg" full className="mt-6">
            Back to the front page
          </ButtonLink>
          <p className="mt-5 text-[14px]">
            <Link href="/desk" className="font-semibold text-accent hover:underline underline-offset-4">
              Go to my desk
            </Link>
          </p>
        </div>
        <p className="mt-5 text-center text-[13px] text-meta">{SITE.mission}</p>
      </div>
    </div>
  );
}
