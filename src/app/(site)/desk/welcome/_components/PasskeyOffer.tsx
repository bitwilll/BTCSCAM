"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { ButtonLink } from "@/components/ui";
import { addPasskey } from "@/components/auth/passkey-client";

// The optional "add a passkey" step on the welcome page shown after sign-up.

const noop = () => () => {};

export function PasskeyOffer({ hasPasskey }: { hasPasskey: boolean }) {
  const supported = useSyncExternalStore(noop, browserSupportsWebAuthn, () => true);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(hasPasskey);
  const [error, setError] = useState<string | null>(null);

  async function add() {
    setBusy(true);
    setError(null);
    const result = await addPasskey("");
    if (result.ok) setDone(true);
    else setError(result.error);
    setBusy(false);
  }

  if (done) {
    return (
      <div className="mt-6 border-t border-rule pt-6">
        <div className="kicker text-safe">Passkey added</div>
        <p className="mt-3 text-[16px] leading-[1.6] text-body-2" style={{ textWrap: "pretty" }}>
          Next time, choose &ldquo;Log in with a passkey&rdquo; and use your fingerprint, face or
          screen lock. Your password still works too.
        </p>
        <ButtonLink href="/desk" variant="primary" size="lg" full className="mt-5">
          Go to my desk
        </ButtonLink>
      </div>
    );
  }

  if (!supported) {
    return (
      <div className="mt-6 border-t border-rule pt-6">
        <p className="text-[16px] leading-[1.6] text-body-2" style={{ textWrap: "pretty" }}>
          This browser cannot create passkeys. You can add one later from a current version of
          Safari, Chrome, Edge or Firefox, under Edit profile.
        </p>
        <ButtonLink href="/desk" variant="primary" size="lg" full className="mt-5">
          Go to my desk
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="mt-6 border-t border-rule pt-6">
      <h2 className="font-display text-[20px] text-ink">
        Add a passkey <span className="font-sans text-[14px] font-normal text-meta">(optional)</span>
      </h2>
      <p className="mt-3 text-[16px] leading-[1.6] text-body-2" style={{ textWrap: "pretty" }}>
        Log in next time with your fingerprint, face or screen lock instead of typing your
        password. A passkey only works on the real btcscam.com, so a lookalike site cannot trick
        you into handing it over.
      </p>
      <button
        type="button"
        onClick={add}
        disabled={busy}
        className="mt-5 inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 border border-ink bg-ink px-6 py-2.5 font-sans text-[16px] font-semibold text-paper hover:bg-action-hover disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "Waiting for your device…" : "Add a passkey"}
      </button>
      {error && (
        <p role="alert" className="mt-3 text-[14px] leading-[1.5] text-danger">
          {error}
        </p>
      )}
      <p className="mt-5 text-[14px]">
        <Link href="/desk" className="font-semibold text-accent hover:underline underline-offset-4">
          Not now, go to my desk
        </Link>
      </p>
      <p className="mt-2 text-[13px] leading-[1.5] text-meta">
        You can add one later under Edit profile.
      </p>
    </div>
  );
}
