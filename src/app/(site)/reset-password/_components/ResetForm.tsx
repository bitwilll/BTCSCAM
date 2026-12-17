"use client";

import { useActionState, useSyncExternalStore } from "react";
import Link from "next/link";
import { resetPasswordAction, type AuthState } from "@/actions/auth";
import { Button } from "@/components/ui";

const LABEL = "mb-1.5 block text-[14px] font-medium text-ink";
const INPUT =
  "w-full h-12 px-3.5 border border-line-strong bg-card text-[16px] text-ink outline-none focus:border-ink";

const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};
const readToken = () => window.location.hash.slice(1);

export function ResetForm({ minLength }: { minLength: number }) {
  // The token is the part of the address after the "#". Unknown on the server.
  const token = useSyncExternalStore(subscribe, readToken, () => null);
  const [state, action, pending] = useActionState<AuthState, FormData>(resetPasswordAction, null);

  if (token === null) return <p className="mt-4 text-[16px] text-meta">Checking your link…</p>;

  if (!token)
    return (
      <>
        <p className="mt-3 text-[16px] leading-[1.6] text-body-2" style={{ textWrap: "pretty" }}>
          This page only works when opened from a password-reset link. If yours was cut short, copy
          the whole link again and paste it into the address bar.
        </p>
        <p className="mt-6 border-t border-rule pt-5 text-[14px]">
          <Link href="/login" className="font-semibold text-accent hover:underline underline-offset-4">
            Back to log in
          </Link>
        </p>
      </>
    );

  return (
    <>
      <p className="mt-3 text-[16px] leading-[1.6] text-body-2" style={{ textWrap: "pretty" }}>
        Pick a new password for your account. Anyone still logged in to it will be logged out.
      </p>
      <form action={action} className="mt-6 space-y-5">
        <input type="hidden" name="token" value={token} />
        <label className="block">
          <span className={LABEL}>New password</span>
          <input
            name="next"
            type="password"
            required
            minLength={minLength}
            autoComplete="new-password"
            className={INPUT}
          />
          <span className="mt-1.5 block text-[13px] text-meta">At least {minLength} characters.</span>
        </label>
        <label className="block">
          <span className={LABEL}>New password again</span>
          <input
            name="confirm"
            type="password"
            required
            minLength={minLength}
            autoComplete="new-password"
            className={INPUT}
          />
        </label>
        {state?.error && (
          <p role="alert" className="text-[14px] leading-[1.5] text-danger">
            {state.error}
          </p>
        )}
        <Button type="submit" variant="primary" size="lg" full disabled={pending}>
          {pending ? "Saving…" : "Set new password"}
        </Button>
      </form>
    </>
  );
}
