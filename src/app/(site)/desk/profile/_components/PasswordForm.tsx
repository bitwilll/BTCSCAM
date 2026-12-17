"use client";

import { useActionState, useEffect, useRef } from "react";
import { changePassword, type PasswordState } from "@/actions/account";
import { Button } from "@/components/ui";

// The "Password" block on the profile page.

const LABEL = "mb-1.5 block text-[14px] font-medium text-ink";
const INPUT =
  "w-full h-12 px-3.5 border border-line-strong bg-card text-[16px] text-ink outline-none focus:border-ink";

export function PasswordForm({ minLength }: { minLength: number }) {
  const [state, action, pending] = useActionState<PasswordState, FormData>(changePassword, null);
  const form = useRef<HTMLFormElement>(null);

  // Clear the three fields once the change has gone through.
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  return (
    <section className="border border-rule bg-card p-6 sm:p-7" aria-labelledby="password-heading">
      <div className="mb-5 border-b border-ink pb-2.5">
        <h2 id="password-heading" className="font-display text-[22px] sm:text-[24px] text-ink">
          Password
        </h2>
      </div>
      <form ref={form} action={action} className="space-y-5">
        <label className="block">
          <span className={LABEL}>Current password</span>
          <input name="current" type="password" required autoComplete="current-password" className={INPUT} />
        </label>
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
        {state?.ok && state.message && (
          <p role="status" className="text-[14px] leading-[1.5] text-safe">
            {state.message}
          </p>
        )}

        <Button type="submit" variant="ghost" size="md" disabled={pending}>
          {pending ? "Changing…" : "Change password"}
        </Button>
      </form>
    </section>
  );
}
