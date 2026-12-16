"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { forgetChat, sendChatMessage } from "@/actions/chat";
import { CHAT_MAX_LENGTH, NO_THREAD, type ChatThread } from "@/lib/chat-shared";

// The chat bubble on every public page. What a visitor sends is stored and shown to
// staff in the console (/admin/chat); a staff reply is fetched back from /api/chat.
//
// Nothing here may claim more than has happened. There is no "live" badge, no canned
// answer and no promise of a quick reply: a message is called delivered only once the
// server has stored it, and a failure says that nobody received it.

const POLL_OPEN_MS = 5_000; // panel open: the visitor is waiting on it
const POLL_CLOSED_MS = 45_000; // panel closed: only to raise the unread badge
const SEEN_KEY = "btcscam_chat_seen"; // time of the newest staff reply already shown

function readSeen(): string {
  try {
    return window.localStorage.getItem(SEEN_KEY) ?? "";
  } catch {
    return "";
  }
}

function stamp(iso: string): string {
  const d = new Date(iso);
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === new Date().toDateString()) return time;
  return `${d.toLocaleDateString([], { month: "short", day: "numeric" })}, ${time}`;
}

export function ChatWidget({
  resume,
  signedIn,
}: {
  /** This browser or account may already have a conversation: look for it on load. */
  resume: boolean;
  signedIn: boolean;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [thread, setThread] = useState<ChatThread | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmForget, setConfirmForget] = useState(false);
  const [seen, setSeen] = useState(() => (typeof window === "undefined" ? "" : readSeen()));

  const openRef = useRef(false);
  // Bumped whenever this browser changes the conversation, so an answer to an earlier
  // question about its state cannot overwrite the newer one.
  const epoch = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const markSeen = useCallback((t: ChatThread) => {
    const newest = t.messages.filter((m) => m.fromStaff).at(-1)?.at;
    if (!newest) return;
    setSeen((prev) => (newest > prev ? newest : prev));
    try {
      if (newest > readSeen()) window.localStorage.setItem(SEEN_KEY, newest);
    } catch {
      // Storage is blocked: the badge just cannot be remembered across pages.
    }
  }, []);

  const load = useCallback(async () => {
    const asked = epoch.current;
    try {
      const res = await fetch("/api/chat", { cache: "no-store" });
      if (!res.ok || asked !== epoch.current) return;
      const next = (await res.json()) as ChatThread;
      if (asked !== epoch.current) return;
      setThread(next);
      if (openRef.current) markSeen(next);
    } catch {
      // Offline or a failed request: keep showing what we have and try again later.
    }
  }, [markSeen]);

  const hasConversation = thread ? thread.status !== "none" : false;
  // Until the first answer arrives, look only if there may be something to find. A
  // closed conversation no longer changes, so there is nothing to keep asking about.
  const watching = thread ? thread.status === "open" : resume;

  useEffect(() => {
    if (!watching) return;
    const check = () => {
      if (document.visibilityState === "visible") void load();
    };
    check();
    const timer = window.setInterval(check, open ? POLL_OPEN_MS : POLL_CLOSED_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [watching, open, load]);

  const count = thread?.messages.length ?? 0;
  useEffect(() => {
    const el = scrollRef.current;
    if (open && el) el.scrollTop = el.scrollHeight;
  }, [open, count, error, sending]);

  function toggle(next: boolean) {
    openRef.current = next;
    setOpen(next);
    setConfirmForget(false);
    if (next && thread) markSeen(thread);
  }

  async function send() {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setError(null);
    try {
      const result = await sendChatMessage(text, pathname);
      epoch.current += 1;
      if (result.ok) {
        setThread(result.thread);
        markSeen(result.thread);
        setDraft("");
      } else {
        setError(result.error);
      }
    } catch {
      setError(
        "Not sent: the site could not be reached, so nobody has received this message. It is still in the box. Try again, or reload the page.",
      );
    } finally {
      setSending(false);
    }
  }

  async function forget() {
    setError(null);
    try {
      await forgetChat();
      epoch.current += 1;
      setThread(NO_THREAD);
      setConfirmForget(false);
      setSeen("");
      try {
        window.localStorage.removeItem(SEEN_KEY);
      } catch {
        // Nothing was stored.
      }
    } catch {
      setConfirmForget(false);
      setError("The chat could not be removed just now. Try again.");
    }
  }

  const messages = thread?.messages ?? [];
  const last = messages.at(-1);
  const unread = open ? 0 : messages.filter((m) => m.fromStaff && m.at > seen).length;
  const closed = thread?.status === "closed";
  const overLimit = draft.length > CHAT_MAX_LENGTH;

  return (
    <>
      {/* FAB */}
      <button
        onClick={() => toggle(!open)}
        aria-label={
          open
            ? "Close the watchdesk chat"
            : unread
              ? `Message the watchdesk, ${unread} unread ${unread === 1 ? "reply" : "replies"}`
              : "Message the watchdesk"
        }
        aria-expanded={open}
        className="fixed right-5 bottom-5 z-[290] w-14 h-14 rounded-full bg-ink border-0 text-paper flex items-center justify-center cursor-pointer shadow-[0_6px_20px_rgba(16,16,16,.3)] transition-transform hover:scale-106 hover:shadow-[0_10px_28px_rgba(16,16,16,.4)]"
      >
        {open ? (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        ) : (
          <>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
            </svg>
            {unread > 0 && (
              <span
                className="absolute -top-1 -right-1 min-w-6 h-6 px-1.5 rounded-full bg-danger text-white border-2 border-paper font-sans font-bold text-[14px] leading-none flex items-center justify-center"
                aria-hidden="true"
              >
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </>
        )}
      </button>

      {/* Panel */}
      {open && (
        <div
          role="dialog"
          aria-label="Message the watchdesk"
          onKeyDown={(e) => {
            if (e.key === "Escape") toggle(false);
          }}
          className="fixed right-5 bottom-24 z-[290] w-[min(370px,calc(100vw-40px))] max-h-[calc(100dvh-7rem)] bg-card border border-ink shadow-overlay flex flex-col fade-up-fast"
        >
          <div className="bg-dark text-paper px-4 py-3 flex justify-between items-center gap-2.5 shrink-0">
            <span className="font-sans font-bold text-[16px] tracking-[.05em]">MESSAGE THE WATCHDESK</span>
            <button
              onClick={() => toggle(false)}
              aria-label="Close chat"
              className="bg-transparent border border-body-2 text-paper font-sans font-bold text-[14px] px-2 py-0.5 cursor-pointer hover:border-paper"
            >
              ✕
            </button>
          </div>

          <div
            ref={scrollRef}
            className="min-h-0 max-h-[340px] overflow-y-auto p-4 flex flex-col gap-2.5 bg-paper"
          >
            <p className="text-[14px] leading-normal text-body-2 border border-rule bg-card px-3 py-2.5">
              What you send here goes to the staff inbox, where a volunteer reads and answers it. Nobody
              watches this chat around the clock, so a reply can take hours.{" "}
              {signedIn
                ? "It appears here whenever you are signed in, so check back."
                : "It appears here, in this browser, so check back."}{" "}
              <span className="font-bold text-ink">
                Never send a seed phrase, private key or password, not even to us.
              </span>
            </p>

            <div className="flex flex-col gap-2.5" aria-live="polite">
              {messages.map((m) => (
                <div key={m.id} className={m.fromStaff ? "" : "text-right"}>
                  <div className="text-[14px] text-meta mb-0.5">
                    {m.fromStaff ? "Watchdesk" : "You"} · {stamp(m.at)}
                  </div>
                  <div
                    className={`inline-block max-w-[85%] text-left px-3 py-2 text-[16px] leading-normal whitespace-pre-wrap [overflow-wrap:anywhere] ${
                      m.fromStaff ? "bg-surface-alt text-ink" : "bg-ink text-paper"
                    }`}
                  >
                    {m.body}
                  </div>
                </div>
              ))}
            </div>

            <div role="status" className="text-[14px] leading-normal text-meta empty:hidden">
              {sending
                ? "Sending…"
                : closed
                  ? "The watchdesk has closed this conversation. A new message starts a new one."
                  : last && !last.fromStaff
                    ? "Delivered to the staff inbox. No reply yet."
                    : null}
            </div>

            {error && (
              <p role="alert" className="text-[14px] leading-normal font-bold text-danger">
                {error}
              </p>
            )}
          </div>

          <div className="px-3 py-2.5 bg-warn text-warn-fg text-[14px] leading-normal border-t border-rule shrink-0">
            <span className="font-bold">Money moved just now? Do not wait for a reply.</span> Stop contact,
            screenshot everything and{" "}
            <Link href="/report" onClick={() => toggle(false)} className="font-bold underline underline-offset-2">
              file a report
            </Link>
            , or{" "}
            <Link href="/consultation" onClick={() => toggle(false)} className="font-bold underline underline-offset-2">
              ask for a consultation
            </Link>
            .
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
            className="flex gap-2 p-3 border-t-2 border-ink bg-card shrink-0"
          >
            <label htmlFor="chat-draft" className="sr-only">
              Your message
            </label>
            <textarea
              id="chat-draft"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                // Enter sends on a computer (Shift+Enter for a new line). On a touch
                // keyboard there is no Shift+Enter, so Enter stays a new line there.
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing &&
                  window.matchMedia("(pointer: fine)").matches
                ) {
                  e.preventDefault();
                  void send();
                }
              }}
              rows={2}
              placeholder="Type a message…"
              aria-invalid={overLimit}
              className="flex-1 min-w-0 border border-ink px-3 py-2 bg-paper text-ink text-[16px] leading-snug outline-ink resize-none placeholder:text-meta"
            />
            <button
              type="submit"
              disabled={sending || overLimit || !draft.trim()}
              className="px-4 font-sans font-bold text-[14px] bg-ink text-paper border border-ink cursor-pointer hover:bg-action-hover disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {sending ? "…" : "SEND"}
            </button>
          </form>

          <div className="px-3 py-2 bg-surface-dim border-t border-rule text-[14px] leading-normal text-meta shrink-0">
            {overLimit ? (
              <span className="font-bold text-danger-deep">
                {draft.length.toLocaleString("en-US")} of {CHAT_MAX_LENGTH.toLocaleString("en-US")} characters. Shorten
                it to send.
              </span>
            ) : confirmForget ? (
              <span>
                Remove this chat from view? Staff keep what you sent, but you will not see a reply here.{" "}
                <button type="button" onClick={() => void forget()} className="font-bold text-danger-deep underline underline-offset-2 cursor-pointer">
                  Remove
                </button>{" "}
                <button type="button" onClick={() => setConfirmForget(false)} className="font-bold text-ink underline underline-offset-2 cursor-pointer">
                  Keep
                </button>
              </span>
            ) : (
              <span className="flex flex-wrap justify-between gap-x-3 gap-y-1">
                <span className="uppercase tracking-[.02em]">Answered by volunteers · not instant</span>
                {hasConversation && (
                  <button
                    type="button"
                    onClick={() => setConfirmForget(true)}
                    className="underline underline-offset-2 cursor-pointer hover:text-ink"
                  >
                    Remove this chat
                  </button>
                )}
              </span>
            )}
          </div>
        </div>
      )}
    </>
  );
}
