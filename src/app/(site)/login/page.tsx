"use client";

import { useActionState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { loginAction, type AuthState } from "@/actions/auth";
import { Button } from "@/components/ui";
import { PasskeyLogin } from "@/components/auth/PasskeyLogin";

function LoginForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(loginAction, null);
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const justReset = params.get("reset") === "1";

  return (
    <div className="page py-14 lg:py-20 fade-up">
      <div className="mx-auto max-w-[440px]">
        <div className="border border-rule bg-card p-7 sm:p-9">
          <div className="kicker text-accent">Member access</div>
          <h1 className="mt-2 font-display text-[30px] text-ink">Log in</h1>
          {justReset && (
            <p
              role="status"
              className="mt-5 border border-rule bg-safe-soft px-3.5 py-3 text-[15px] leading-[1.5] text-safe-deep"
            >
              Password changed. Log in with your new password.
            </p>
          )}
          <form action={action} className="mt-6 space-y-5">
            <input type="hidden" name="next" value={next} />
            <Field label="Email or username" name="identifier" type="text" autoComplete="username" />
            <Field label="Password" name="password" type="password" autoComplete="current-password" />
            {state?.error && (
              <p role="alert" className="text-[14px] leading-[1.5] text-danger">
                {state.error}
              </p>
            )}
            <Button type="submit" variant="primary" size="lg" full disabled={pending}>
              {pending ? "Signing in…" : "Log in"}
            </Button>
          </form>
          <PasskeyLogin next={next} />
          <div className="mt-7 space-y-2 border-t border-rule pt-5 text-[14px] leading-[1.5] text-meta">
            <p>
              Forgot your password?{" "}
              <a
                href="mailto:community@btcscam.com?subject=Password%20reset"
                className="font-semibold text-accent hover:underline underline-offset-4"
              >
                Email community@btcscam.com
              </a>
            </p>
            <p>
              No account yet?{" "}
              <Link href="/register" className="font-semibold text-accent hover:underline underline-offset-4">
                Join the watch
              </Link>
            </p>
          </div>
        </div>
        <p className="mt-5 text-center text-[13px] text-meta">Community-verified scam intelligence</p>
      </div>
    </div>
  );
}

export function Field({
  label,
  name,
  type = "text",
  autoComplete,
  hint,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[14px] font-medium text-ink">{label}</span>
      <input
        name={name}
        type={type}
        autoComplete={autoComplete}
        required
        className="w-full h-12 px-3.5 border border-line-strong bg-card text-[16px] text-ink outline-none focus:border-ink"
      />
      {hint && <span className="mt-1.5 block text-[13px] text-meta">{hint}</span>}
    </label>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
