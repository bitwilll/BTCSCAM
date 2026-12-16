import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/guards";
import { Container } from "@/components/ui";
import { PasskeyOffer } from "./_components/PasskeyOffer";

// Where a new member lands straight after signing up: a short welcome, and the offer
// to add a passkey while they are here. Skipping it costs nothing; the same thing can
// be done later under Edit profile.

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Welcome",
  description: "Your BTCSCAM.COM account is ready.",
  robots: { index: false, follow: false },
};

export default async function WelcomePage() {
  const user = await requireUser("/desk/welcome");
  const passkeys = await prisma.passkey.count({ where: { userId: user.id } });

  return (
    <Container className="py-16 max-w-md fade-up">
      <div className="border border-ink bg-paper p-8">
        <div className="kicker text-safe">Account created</div>
        <h1
          className="mt-2 font-display text-[32px] leading-[1.15] text-ink [overflow-wrap:anywhere]"
          style={{ textWrap: "balance" }}
        >
          Welcome to the watch, {user.displayName}
        </h1>
        <p className="mt-3 text-[16px] leading-[1.6] text-body-2">
          You are logged in and your account is ready to use.
        </p>
        <PasskeyOffer hasPasskey={passkeys > 0} />
      </div>
    </Container>
  );
}
