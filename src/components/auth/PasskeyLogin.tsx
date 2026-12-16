"use client";

import { useState, useSyncExternalStore } from "react";
import { browserSupportsWebAuthn, startAuthentication } from "@simplewebauthn/browser";

// "Log in with a passkey" on the login page. No username is typed: the browser shows
// the passkeys it holds for this site and the person picks one.

const noop = () => () => {};

export function PasskeyLogin({ next }: { next: string }) {
  // Browsers without WebAuthn get no button at all. False on the server.
  const supported = useSyncExternalStore(noop, browserSupportsWebAuthn, () => false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!supported) return null;

  async function signIn() {
    setBusy(true);
    setError(null);
    try {
      const asked = await fetch("/api/passkeys/login/options", { method: "POST" });
      const options = await asked.json();
      if (!asked.ok) throw new Error(options.error);

      const response = await startAuthentication({ optionsJSON: options });

      const checked = await fetch("/api/passkeys/login/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response, next }),
      });
      const result = await checked.json();
      if (!checked.ok) throw new Error(result.error);

      // A full page load, so every server-rendered part of the page sees the session.
      window.location.assign(result.redirect);
    } catch (e) {
      const name = e instanceof Error ? e.name : "";
      setError(
        name === "NotAllowedError" || name === "AbortError"
          ? "No passkey was used. If you have not added one yet, log in with your password, then add a passkey under Edit profile."
          : (e instanceof Error && e.message) || "Passkey sign-in did not work. Please try again.",
      );
      setBusy(false);
    }
  }

  return (
    <div className="mt-5">
      <div className="flex items-center gap-3" aria-hidden="true">
        <div className="flex-1 border-t border-rule" />
        <span className="text-[14px] text-meta uppercase tracking-[.05em]">or</span>
        <div className="flex-1 border-t border-rule" />
      </div>
      <button
        type="button"
        onClick={signIn}
        disabled={busy}
        className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2.5 border border-ink bg-transparent px-5.5 py-3.5 font-sans text-[14px] font-bold uppercase tracking-[.05em] text-ink hover:bg-ink hover:text-paper disabled:cursor-not-allowed disabled:opacity-50"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="8" cy="8" r="4.2" />
          <path d="M11 11l9.5 9.5M16.5 16.5l2.2-2.2M19.2 19.2l1.8-1.8" />
        </svg>
        {busy ? "Waiting for your passkey…" : "Log in with a passkey"}
      </button>
      {error && (
        <p role="alert" className="mt-3 text-[14px] font-bold leading-[1.5] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
