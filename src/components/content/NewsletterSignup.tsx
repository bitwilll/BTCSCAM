"use client";

import { useState, useTransition } from "react";
import { subscribeAction } from "@/actions/engagement";

export function NewsletterSignup({
  list = "rug-report",
  variant = "dark",
  cta = "Subscribe",
}: {
  list?: string;
  variant?: "dark" | "light";
  cta?: string;
}) {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dark = variant === "dark";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await subscribeAction(email, list);
          setMsg({ ok: r.ok, text: r.ok ? r.message ?? "Subscribed." : r.error ?? "Error" });
          if (r.ok) setEmail("");
        });
      }}
      className="w-full"
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@email.com"
          aria-label="Email address"
          className={`min-w-0 flex-1 h-12 px-3.5 text-[16px] border ${
            dark
              ? "bg-white/5 border-white/25 text-white placeholder:text-white/45 focus:border-white outline-none"
              : "bg-card border-line-strong text-ink focus:border-ink outline-none"
          }`}
        />
        <button
          type="submit"
          disabled={pending}
          className={`flex-none h-12 px-5 text-[15px] font-semibold cursor-pointer disabled:opacity-50 ${
            dark ? "bg-brand text-ink hover:brightness-95" : "bg-ink text-paper hover:bg-action-hover"
          }`}
        >
          {pending ? "…" : cta}
        </button>
      </div>
      {msg && (
        <p role="status" className={`text-[14px] mt-2 ${msg.ok ? (dark ? "text-up" : "text-safe") : dark ? "text-down" : "text-danger"}`}>
          {msg.text}
        </p>
      )}
    </form>
  );
}
