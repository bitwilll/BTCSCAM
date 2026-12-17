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
      {/* Launcher */}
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
        className="fixed right-5 bottom-5 z-[290] flex h-[52px] w-[52px] cursor-pointer items-center justify-center rounded-full border border-paper/25 bg-ink text-paper shadow-overlay hover:bg-action-hover"
      >
        {open ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        ) : (
          <>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
            </svg>
            {unread > 0 && (
              <span
                className="absolute -top-1 -right-1 flex h-[22px] min-w-[22px] items-center justify-center rounded-full border border-paper bg-danger px-1.5 font-sans text-[12px] font-bold leading-none text-white"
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
          className="fixed right-5 bottom-[88px] z-[290] flex max-h-[calc(100dvh-7rem)] w-[min(380px,calc(100vw-40px))] flex-col border border-rule bg-card shadow-overlay fade-up-fast"
        >
          <div className="flex shrink-0 items-center justify-between gap-2.5 border-b border-rule py-2 pl-4 pr-2">
            <span className="font-display text-[18px] text-ink">Watchdesk chat</span>
            <button
              onClick={() => toggle(false)}
              aria-label="Close chat"
              className="inline-grid h-9 w-9 cursor-pointer place-items-center border-0 bg-transparent text-body-2 hover:bg-surface-dim hover:text-ink"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>

          <div
            ref={scrollRef}
            className="flex max-h-[340px] min-h-0 flex-col gap-3 overflow-y-auto bg-surface-dim p-4"
          >
            <p className="border border-rule bg-card px-3 py-2.5 text-[14px] leading-normal text-body-2">
              What you send here goes to the staff inbox, where a volunteer reads and answers it. Nobody
              watches this chat around the clock, so a reply can take hours.{" "}
              {signedIn
                ? "It appears here whenever you are signed in, so check back."
                : "It appears here, in this browser, so check back."}{" "}
              <span className="font-semibold text-ink">
                Never send a seed phrase, private key or password, not even to us.
              </span>
            </p>

            <div className="flex flex-col gap-3" aria-live="polite">
              {messages.map((m) => (
                <div key={m.id} className={m.fromStaff ? "" : "text-right"}>
                  <div className="mb-1 text-[13px] text-meta">
                    {m.fromStaff ? "Watchdesk" : "You"} · {stamp(m.at)}
                  </div>
                  <div
                    className={`inline-block max-w-[85%] border px-3 py-2 text-left text-[15px] leading-normal whitespace-pre-wrap [overflow-wrap:anywhere] ${
                      m.fromStaff ? "border-rule bg-card text-ink" : "border-ink bg-ink text-paper"
                    }`}
                  >
                    {m.body}
                  </div>
                </div>
              ))}
            </div>

            <div role="status" className="text-[13px] leading-normal text-meta empty:hidden">
              {sending
                ? "Sending…"
                : closed
                  ? "The watchdesk has closed this conversation. A new message starts a new one."
                  : last && !last.fromStaff
                    ? "Delivered to the staff inbox. No reply yet."
                    : null}
            </div>

            {error && (
              <p role="alert" className="text-[14px] leading-normal text-danger">
                {error}
              </p>
            )}
          </div>

          <div className="shrink-0 border-t border-rule bg-warn px-4 py-2.5 text-[13px] leading-normal text-warn-fg">
            <span className="font-semibold">Money moved just now? Do not wait for a reply.</span> Stop contact,
            screenshot everything and{" "}
            <Link href="/report" onClick={() => toggle(false)} className="font-semibold underline underline-offset-2">
              file a report
            </Link>
            , or{" "}
            <Link href="/consultation" onClick={() => toggle(false)} className="font-semibold underline underline-offset-2">
              ask for a consultation
            </Link>
            .
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
            className="flex shrink-0 gap-2 border-t border-rule bg-card p-3"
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
              className="min-w-0 flex-1 resize-none border border-line-strong bg-card px-3.5 py-2.5 text-[16px] leading-snug text-ink outline-none placeholder:text-faint focus:border-ink"
            />
            <button
              type="submit"
              disabled={sending || overLimit || !draft.trim()}
              className="cursor-pointer border border-ink bg-ink px-4 font-sans text-[15px] font-semibold text-paper hover:bg-action-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {sending ? "…" : "Send"}
            </button>
          </form>

          <div className="shrink-0 border-t border-rule bg-card px-4 py-2 text-[13px] leading-normal text-meta">
            {overLimit ? (
              <span className="font-semibold text-danger-deep">
                {draft.length.toLocaleString("en-US")} of {CHAT_MAX_LENGTH.toLocaleString("en-US")} characters. Shorten
                it to send.
              </span>
            ) : confirmForget ? (
              <span>
                Remove this chat from view? Staff keep what you sent, but you will not see a reply here.{" "}
                <button type="button" onClick={() => void forget()} className="cursor-pointer font-semibold text-danger-deep underline underline-offset-2">
                  Remove
                </button>{" "}
                <button type="button" onClick={() => setConfirmForget(false)} className="cursor-pointer font-semibold text-ink underline underline-offset-2">
                  Keep
                </button>
              </span>
            ) : (
              <span className="flex flex-wrap justify-between gap-x-3 gap-y-1">
                <span>Answered by volunteers, not instant</span>
                {hasConversation && (
                  <button
                    type="button"
                    onClick={() => setConfirmForget(true)}
                    className="cursor-pointer underline underline-offset-2 hover:text-ink"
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
