"use client";

import { useState, useTransition } from "react";
import { closeChat } from "@/actions/chat";

export function ChatClose({ conversationId }: { conversationId: string }) {
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const close = () =>
    start(async () => {
      setErr(null);
      try {
        const r = await closeChat(conversationId);
        if (!r.ok) setErr(r.error ?? "The conversation was not closed.");
      } catch {
        setErr("The conversation was not closed: the site could not be reached.");
      }
      setConfirming(false);
    });

  if (confirming) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[14px] leading-normal text-body-2">
          Close it for good? The visitor is told, and it cannot be reopened.
        </span>
        <button
          type="button"
          disabled={pending}
          onClick={close}
          className="kicker px-3 py-1.5 border bg-danger text-white border-danger cursor-pointer disabled:opacity-50"
        >
          {pending ? "Closing…" : "Close it"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => setConfirming(false)}
          className="kicker px-3 py-1.5 border bg-paper text-body-2 border-ink cursor-pointer hover:text-ink"
        >
          Keep open
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="kicker px-3 py-1.5 border bg-paper text-ink border-ink cursor-pointer hover:bg-ink hover:text-paper"
      >
        Close conversation
      </button>
      <span className="text-[14px] text-meta">For a finished conversation, or for spam.</span>
      {err && <span className="text-[14px] font-bold text-danger">{err}</span>}
    </div>
  );
}
