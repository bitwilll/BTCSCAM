"use client";

import { useRef, useState, useTransition } from "react";
import { replyChat } from "@/actions/chat";
import { CHAT_MAX_LENGTH } from "@/lib/chat-shared";

export function ChatReply({ conversationId }: { conversationId: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const ref = useRef<HTMLTextAreaElement>(null);

  const submit = () => {
    const body = ref.current?.value ?? "";
    start(async () => {
      setMsg(null);
      try {
        const r = await replyChat(conversationId, body);
        if (r.ok) {
          if (ref.current) ref.current.value = "";
          setMsg({ ok: true, text: "Reply sent." });
        } else {
          setMsg({ ok: false, text: r.error ?? "The reply was not sent." });
        }
      } catch {
        setMsg({ ok: false, text: "The reply was not sent: the site could not be reached. Try again." });
      }
    });
  };

  return (
    <div>
      <label className="block">
        <span className="kicker text-body-2 block mb-1.5">Reply to the visitor</span>
        <textarea
          ref={ref}
          rows={4}
          maxLength={CHAT_MAX_LENGTH}
          disabled={pending}
          placeholder="Write a reply…"
          className="w-full border border-ink bg-card text-ink px-3 py-2.5 text-[16px] leading-normal focus:outline-none focus:border-ink disabled:opacity-50"
        />
      </label>
      <p className="mt-1.5 text-[14px] leading-normal text-meta">
        The visitor sees it signed “Watchdesk”, without your name. Never ask for a seed phrase, private key
        or password.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={pending}
          onClick={submit}
          className="kicker inline-flex items-center justify-center bg-ink text-paper border border-ink hover:bg-action-hover px-4 py-2.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {pending ? "Sending…" : "Send reply"}
        </button>
        {msg && (
          <span role="status" className={`text-[14px] font-bold ${msg.ok ? "text-safe" : "text-danger"}`}>
            {msg.text}
          </span>
        )}
      </div>
    </div>
  );
}
