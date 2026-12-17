"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateCartItem, removeCartItem } from "@/actions/store";

const STEP =
  "h-9 w-9 flex-none cursor-pointer border border-line-strong bg-card text-[16px] text-ink hover:border-ink disabled:cursor-not-allowed disabled:opacity-50";

// Quantity stepper and remove link for one cart row.
export function CartControls({ itemId, quantity }: { itemId: string; quantity: number }) {
  const router = useRouter();
  const [qty, setQty] = useState(quantity);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const commit = (next: number) => {
    const clamped = Math.max(0, Math.min(99, next));
    setQty(clamped);
    start(async () => {
      setErr(null);
      const r = await updateCartItem(itemId, clamped);
      if (!r.ok) {
        setErr(r.error ?? "Could not update.");
        setQty(quantity);
        return;
      }
      router.refresh();
    });
  };

  const remove = () =>
    start(async () => {
      setErr(null);
      const r = await removeCartItem(itemId);
      if (!r.ok) {
        setErr(r.error ?? "Could not remove.");
        return;
      }
      router.refresh();
    });

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={pending}
        onClick={() => commit(qty - 1)}
        className={STEP}
      >
        −
      </button>
      <span className="min-w-7 text-center text-[15px] font-semibold text-ink">{qty}</span>
      <button
        type="button"
        aria-label="Increase quantity"
        disabled={pending}
        onClick={() => commit(qty + 1)}
        className={STEP}
      >
        +
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={remove}
        className="ml-2 cursor-pointer text-[14px] font-semibold text-danger hover:underline underline-offset-4 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Remove
      </button>
      {err && <span className="text-[14px] text-danger">{err}</span>}
    </div>
  );
}
