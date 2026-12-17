"use client";

import { useState, useTransition } from "react";
import { toggleSaveArticle } from "@/actions/engagement";

// Small hairline button, the same size as Button size="sm".
export function SaveButton({ articleId, initialSaved = false }: { articleId: string; initialSaved?: boolean }) {
  const [saved, setSaved] = useState(initialSaved);
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  return (
    <button
      onClick={() =>
        start(async () => {
          setErr(null);
          const r = await toggleSaveArticle(articleId);
          if (r.ok) setSaved(r.message === "saved");
          else setErr(r.error ?? "Error");
        })
      }
      disabled={pending}
      className={`inline-flex min-h-9 items-center justify-center px-3.5 py-1.5 font-sans text-[14px] font-semibold border cursor-pointer disabled:opacity-60 ${
        saved
          ? "border-rule bg-surface-alt text-ink"
          : "border-rule bg-transparent text-body-2 hover:border-ink hover:text-ink"
      }`}
      title={err ?? undefined}
    >
      {saved ? "✓ Saved" : "Save"}
    </button>
  );
}
