"use client";

import { useState } from "react";

// Small hairline button, the same size as Button size="sm".
export function CopyLinkButton() {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          // clipboard unavailable — leave the label unchanged
        }
      }}
      className={`inline-flex min-h-9 items-center justify-center px-3.5 py-1.5 font-sans text-[14px] font-semibold border cursor-pointer ${
        copied
          ? "border-rule text-safe"
          : "border-rule text-body-2 hover:border-ink hover:text-ink"
      }`}
    >
      {copied ? "Link copied" : "Copy link"}
    </button>
  );
}
