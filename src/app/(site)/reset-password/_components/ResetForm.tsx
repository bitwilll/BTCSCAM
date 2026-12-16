"use client";

import { useActionState, useSyncExternalStore } from "react";
import { resetPasswordAction, type AuthState } from "@/actions/auth";
import { Button, ButtonLink } from "@/components/ui";

const INPUT =
  "w-full border border-ink bg-paper px-3.5 py-3 text-[16px] font-sans focus:outline-none focus:bg-card";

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
        <ButtonLink href="/login" variant="ghost" size="md" full className="mt-6">
          Back to log in
        </ButtonLink>
      </>
    );

  return (
    <>
      <p className="mt-3 text-[16px] leading-[1.6] text-body-2" style={{ textWrap: "pretty" }}>
        Pick a new password for your account. Anyone still logged in to it will be logged out.
      </p>
      <form action={action} className="mt-6 space-y-4">
        <input type="hidden" name="token" value={token} />
        <label className="block">
          <span className="kicker block mb-2">New password</span>
          <input
            name="next"
            type="password"
            required
            minLength={minLength}
            autoComplete="new-password"
            className={INPUT}
          />
          <span className="mt-1.5 block text-[14px] text-meta">At least {minLength} characters.</span>
        </label>
        <label className="block">
          <span className="kicker block mb-2">New password again</span>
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
          <p role="alert" className="text-[14px] font-bold leading-[1.5] text-danger">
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
