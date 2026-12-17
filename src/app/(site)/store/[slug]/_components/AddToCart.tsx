"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { addToCart } from "@/actions/store";

const STEP =
  "h-12 w-12 flex-none cursor-pointer border border-line-strong bg-card text-[18px] text-ink hover:border-ink";

export function AddToCart({ productId }: { productId: string }) {
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const clamp = (n: number) => Math.max(1, Math.min(99, n));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Decrease quantity"
            onClick={() => {
              setQty((q) => clamp(q - 1));
              setAdded(false);
            }}
            className={STEP}
          >
            −
          </button>
          <label className="sr-only" htmlFor="qty">
            Quantity
          </label>
          <input
            id="qty"
            type="number"
            min={1}
            max={99}
            value={qty}
            onChange={(e) => {
              setQty(clamp(Number(e.target.value) || 1));
              setAdded(false);
            }}
            className="h-12 w-16 border border-line-strong bg-card text-center text-[16px] text-ink outline-none focus:border-ink"
          />
          <button
            type="button"
            aria-label="Increase quantity"
            onClick={() => {
              setQty((q) => clamp(q + 1));
              setAdded(false);
            }}
            className={STEP}
          >
            +
          </button>
        </div>

        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              setErr(null);
              const r = await addToCart(productId, qty);
              if (r.ok) setAdded(true);
              else setErr(r.error ?? "Could not add to cart.");
            })
          }
          className="inline-flex min-h-12 cursor-pointer items-center justify-center border border-ink bg-ink px-6 py-2.5 text-[16px] font-semibold text-paper hover:bg-action-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Adding…" : "Add to cart"}
        </button>
      </div>

      {added && (
        <div className="mt-4 inline-flex flex-wrap items-center gap-x-4 gap-y-1 border border-safe px-4 py-3">
          <span className="text-[15px] font-semibold text-safe">✓ Added to cart</span>
          <Link
            href="/cart"
            className="text-[14px] font-semibold text-accent hover:underline underline-offset-4"
          >
            Go to cart →
          </Link>
        </div>
      )}
      {err && <p className="mt-3 text-[14px] text-danger">{err}</p>}
    </div>
  );
}
