"use client";

import { useActionState, useEffect, useRef } from "react";
import { changePassword, type PasswordState } from "@/actions/account";
import { Button } from "@/components/ui";

// The "Password" block on the profile page.

const INPUT =
  "w-full border border-ink bg-paper px-3.5 py-3 text-[16px] font-sans focus:outline-none focus:bg-card";

export function PasswordForm({ minLength }: { minLength: number }) {
  const [state, action, pending] = useActionState<PasswordState, FormData>(changePassword, null);
  const form = useRef<HTMLFormElement>(null);

  // Clear the three fields once the change has gone through.
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  return (
    <section className="mt-12" aria-labelledby="password-heading">
      <div className="flex items-center gap-[18px]">
        <h2 id="password-heading" className="kicker text-ink">
          Password
        </h2>
        <div className="flex-1 border-t border-ink" />
      </div>
      <form ref={form} action={action} className="mt-5 space-y-5">
        <label className="block">
          <span className="kicker block mb-2">Current password</span>
          <input name="current" type="password" required autoComplete="current-password" className={INPUT} />
        </label>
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
          <p role="alert" className="text-[14px] font-bold text-danger">
            {state.error}
          </p>
        )}
        {state?.ok && state.message && (
          <p role="status" className="text-[14px] font-bold text-safe">
            {state.message}
          </p>
        )}

        <Button type="submit" variant="primary" size="md" disabled={pending}>
          {pending ? "Changing…" : "Change password"}
        </Button>
      </form>
    </section>
  );
}
