"use client";

import { useState } from "react";

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {
          /* clipboard blocked */
        }
      }}
      className={`inline-flex min-h-9 flex-none cursor-pointer items-center gap-1.5 border bg-card px-3.5 py-1.5 text-[14px] font-semibold ${
        copied ? "border-safe text-safe" : "border-line-strong text-ink hover:border-ink"
      }`}
    >
      {copied ? "✓ Copied" : label}
    </button>
  );
}
