"use client";

import { useActionState } from "react";
import Link from "next/link";
import { registerAction, type AuthState } from "@/actions/auth";
import { Button } from "@/components/ui";
import { Field } from "../login/page";

export default function RegisterPage() {
  const [state, action, pending] = useActionState<AuthState, FormData>(registerAction, null);

  return (
    <div className="page py-14 lg:py-20 fade-up">
      <div className="mx-auto max-w-[440px]">
        <div className="border border-rule bg-card p-7 sm:p-9">
          <div className="kicker text-accent">New member</div>
          <h1 className="mt-2 font-display text-[30px] text-ink">Join the watch</h1>
          <form action={action} className="mt-6 space-y-5">
            <Field label="Display name" name="displayName" autoComplete="name" />
            <Field label="Username" name="username" hint="Letters, numbers, underscores" />
            <Field label="Email" name="email" type="email" autoComplete="email" />
            <Field
              label="Password"
              name="password"
              type="password"
              autoComplete="new-password"
              hint="At least 8 characters"
            />
            {state?.error && (
              <p role="alert" className="text-[14px] leading-[1.5] text-danger">
                {state.error}
              </p>
            )}
            <Button type="submit" variant="primary" size="lg" full disabled={pending}>
              {pending ? "Creating account…" : "Create account"}
            </Button>
          </form>
          <p className="mt-7 border-t border-rule pt-5 text-[14px] leading-[1.5] text-meta">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-accent hover:underline underline-offset-4">
              Log in
            </Link>
          </p>
        </div>
        <p className="mt-5 text-center text-[13px] text-meta">
          Report scams, verify entries, protect the community.
        </p>
      </div>
    </div>
  );
}
