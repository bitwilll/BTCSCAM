"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { submitTxHash } from "@/actions/store";
import { Button } from "@/components/ui";

export function TxHashForm({
  orderNumber,
  existingTxHash,
}: {
  orderNumber: string;
  existingTxHash: string | null;
}) {
  const router = useRouter();
  const [txHash, setTxHash] = useState(existingTxHash ?? "");
  const [done, setDone] = useState(Boolean(existingTxHash));
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="border border-rule bg-card p-5">
      <div className="text-[16px] font-semibold text-ink">Already sent payment?</div>
      <p className="mt-1 mb-4 text-[15px] leading-[1.55] text-body-2">
        Paste the transaction hash so a volunteer can confirm it on-chain and release your order.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            setErr(null);
            const r = await submitTxHash(orderNumber, txHash.trim());
            if (r.ok) {
              setDone(true);
              router.refresh();
            } else {
              setErr(r.error ?? "Could not submit hash.");
            }
          });
        }}
        className="flex flex-col gap-3 sm:flex-row"
      >
        <label className="sr-only" htmlFor="txHash">
          Transaction hash
        </label>
        <input
          id="txHash"
          name="txHash"
          value={txHash}
          onChange={(e) => {
            setTxHash(e.target.value);
            setDone(false);
          }}
          placeholder="0x… or transaction id"
          className="mono h-12 min-w-0 flex-1 border border-line-strong bg-card px-3.5 text-[15px] text-ink outline-none focus:border-ink"
        />
        <Button type="submit" variant="primary" size="lg" disabled={pending || txHash.trim().length < 6}>
          {pending ? "Submitting…" : "Submit hash"}
        </Button>
      </form>
      {done && !err && (
        <p className="mt-3 text-[14px] font-semibold text-safe">✓ Recorded. Awaiting confirmation.</p>
      )}
      {err && <p className="mt-3 text-[14px] text-danger">{err}</p>}
    </div>
  );
}
