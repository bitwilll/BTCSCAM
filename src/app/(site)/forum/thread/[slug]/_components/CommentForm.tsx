"use client";

import { useActionState, useEffect, useRef } from "react";
import { addComment, type CommentState } from "@/actions/forum";
import { Button } from "@/components/ui";

export function CommentForm({
  threadId,
  parentId,
  compact = false,
  autoFocus = false,
  onSubmitted,
  posterName,
  posterTs,
}: {
  threadId: string;
  parentId?: string;
  compact?: boolean;
  autoFocus?: boolean;
  onSubmitted?: () => void;
  posterName?: string;
  posterTs?: number;
}) {
  const [state, action, pending] = useActionState<CommentState, FormData>(addComment, null);
  const ref = useRef<HTMLTextAreaElement>(null);
  const handled = useRef(false);

  useEffect(() => {
    if (state?.ok && !handled.current) {
      handled.current = true;
      ref.current?.form?.reset();
      onSubmitted?.();
    }
  }, [state, onSubmitted]);

  const isReply = Boolean(parentId);

  return (
    <form action={action} className={`border border-rule bg-card ${compact ? "p-4" : "p-5"}`}>
      <input type="hidden" name="threadId" value={threadId} />
      {parentId && <input type="hidden" name="parentId" value={parentId} />}
      <textarea
        ref={ref}
        name="body"
        required
        rows={3}
        autoFocus={autoFocus}
        aria-label={isReply ? "Your reply" : "Your reply to the thread"}
        placeholder="Sourced claims only. Speculation gets labelled."
        className="w-full px-3.5 py-3 border border-line-strong bg-card text-[16px] leading-[1.55] text-ink placeholder:text-faint outline-none focus:border-ink resize-y"
      />
      {state?.error && (
        <p role="alert" className="mt-2 text-[14px] text-danger">
          {state.error}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-[13px] text-meta">
          {isReply ? "Replying as" : "Posting as"}{" "}
          {posterName ? (
            <>
              <span className="font-semibold text-body-2">{posterName}</span>
              {typeof posterTs === "number" && <> · TS {posterTs}</>}
            </>
          ) : (
            "the watch"
          )}
        </span>
        <div className="flex items-center gap-2">
          {isReply && onSubmitted && (
            <button
              type="button"
              onClick={onSubmitted}
              className="inline-flex min-h-9 items-center px-3.5 py-1.5 text-[14px] font-semibold text-body-2 hover:bg-surface-alt hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
          )}
          <Button type="submit" variant="primary" size="sm" disabled={pending}>
            {pending ? "Posting…" : "Post reply"}
          </Button>
        </div>
      </div>
    </form>
  );
}
