"use client";

import { useState, useTransition } from "react";
import { createPasswordResetLink } from "@/actions/admin-users";

// "Create reset link" on the manage-user page. The link is shown once, here, for the
// staff member to pass on; it is not stored anywhere and nothing is emailed.

export function ResetLink({
  targetId,
  hours,
  disabledReason,
}: {
  targetId: string;
  hours: number;
  disabledReason?: string;
}) {
  const [pending, start] = useTransition();
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function create() {
    start(async () => {
      setError(null);
      setCopied(false);
      const r = await createPasswordResetLink(targetId);
      if (r.ok && r.path) setLink(window.location.origin + r.path);
      else setError(r.error ?? "The link could not be created.");
    });
  }

  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="border border-rule bg-surface-dim p-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="kicker text-ink">Password</div>
          <p className="mono text-[11px] text-meta mt-1">
            Creates a one-time link. Whoever opens it chooses a new password for this account.
          </p>
        </div>
        <button
          type="button"
          disabled={!!disabledReason || pending}
          onClick={create}
          className="kicker shrink-0 bg-ink px-4 py-2.5 text-paper hover:bg-action-hover disabled:cursor-not-allowed disabled:opacity-40"
        >
          {pending ? "…" : link ? "New link" : "Create reset link"}
        </button>
      </div>

      {disabledReason && <p className="mono text-[11px] text-danger mt-3">{disabledReason}</p>}
      {error && (
        <p role="alert" className="mono text-[11px] text-danger mt-3">
          {error}
        </p>
      )}

      {link && (
        <div className="mt-4">
          <div className="flex gap-2">
            <input
              readOnly
              value={link}
              aria-label="Password reset link"
              onFocus={(e) => e.currentTarget.select()}
              className="mono min-w-0 flex-1 border border-ink bg-card px-3 py-2.5 text-[12px] text-ink"
            />
            <button
              type="button"
              onClick={copy}
              className="kicker shrink-0 border border-ink bg-transparent px-4 py-2.5 text-ink hover:bg-ink hover:text-paper"
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="mono text-[11px] text-meta mt-2 leading-[1.6]">
            Works once and expires in {hours} hours. Send it to the account owner privately: anyone
            who has this link can take over the account. It will not be shown again.
          </p>
        </div>
      )}
    </div>
  );
}
