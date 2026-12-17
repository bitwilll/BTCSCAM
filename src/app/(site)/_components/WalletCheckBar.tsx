"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// "Check before you send": one field that hands the address or domain to /wallet-test.
export function WalletCheckBar({ size = "md" }: { size?: "md" | "lg" }) {
  const [q, setQ] = useState("");
  const router = useRouter();
  const h = size === "lg" ? "h-14" : "h-12";

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(q.trim() ? `/wallet-test?q=${encodeURIComponent(q.trim())}` : "/wallet-test");
      }}
      className="flex flex-col gap-2 sm:flex-row"
    >
      <div className="relative min-w-0 flex-1">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-faint"
        >
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4.5 4.5" />
        </svg>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Paste a wallet address or domain"
          aria-label="Wallet address or domain to check"
          className={`w-full ${h} border border-line-strong bg-card pl-12 pr-4 text-[16px] text-ink outline-none focus:border-ink mono placeholder:font-sans`}
        />
      </div>
      <button
        type="submit"
        className={`${h} flex-none px-6 text-[15px] font-semibold bg-ink text-paper cursor-pointer hover:bg-action-hover`}
      >
        Run check
      </button>
    </form>
  );
}
