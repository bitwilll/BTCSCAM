"use client";

import { useState, useTransition } from "react";
import { voteAction } from "@/actions/engagement";
import { num } from "@/lib/format";
import { ArrowUpIcon } from "../../../_components/icons";

export function VoteButtons({
  targetType,
  targetId,
  initialScore,
  initialVote = 0,
}: {
  targetType: "thread" | "comment";
  targetId: string;
  initialScore: number;
  initialVote?: 1 | 0 | -1;
}) {
  const [score, setScore] = useState(initialScore);
  const [vote, setVote] = useState<1 | 0 | -1>(initialVote);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function cast(next: 1 | -1) {
    if (pending) return;
    const prevVote = vote;
    const prevScore = score;

    // Mirror the server's toggle logic: same direction clears the vote,
    // opposite direction flips it (delta of 2).
    let newVote: 1 | 0 | -1;
    let delta: number;
    if (prevVote === next) {
      newVote = 0;
      delta = -next;
    } else if (prevVote === 0) {
      newVote = next;
      delta = next;
    } else {
      newVote = next;
      delta = 2 * next;
    }

    setVote(newVote);
    setScore(prevScore + delta);
    setErr(null);

    start(async () => {
      const r = await voteAction(targetType, targetId, next);
      if (!r.ok) {
        setVote(prevVote);
        setScore(prevScore);
        setErr(r.error ?? "Vote failed");
      }
    });
  }

  // Thread: an outline button that fills with ink once the vote is cast.
  if (targetType === "thread") {
    return (
      <button
        type="button"
        aria-label="Upvote thread"
        aria-pressed={vote === 1}
        onClick={() => cast(1)}
        disabled={pending}
        title={err ?? undefined}
        className={`inline-flex min-h-11 items-center gap-2 px-5 py-2 text-[15px] font-semibold border cursor-pointer select-none disabled:opacity-50 ${
          vote === 1
            ? "border-ink bg-ink text-paper"
            : "border-ink bg-transparent text-ink hover:bg-ink hover:text-paper"
        }`}
      >
        <ArrowUpIcon />
        {vote === 1 ? "Upvoted" : "Upvote"} · {num(score)}
      </button>
    );
  }

  // Comment: a quiet button; an ink outline marks a cast vote.
  return (
    <button
      type="button"
      aria-label="Upvote comment"
      aria-pressed={vote === 1}
      onClick={() => cast(1)}
      disabled={pending}
      title={err ?? undefined}
      className={`inline-flex min-h-9 items-center gap-1.5 px-3 py-1.5 text-[14px] font-semibold border cursor-pointer select-none disabled:opacity-50 ${
        vote === 1
          ? "border-ink bg-transparent text-ink"
          : "border-transparent bg-transparent text-body-2 hover:bg-surface-alt hover:text-ink"
      }`}
    >
      <ArrowUpIcon />
      {num(score)}
    </button>
  );
}
