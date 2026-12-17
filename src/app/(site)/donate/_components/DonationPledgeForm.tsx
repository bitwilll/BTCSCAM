"use client";

import { useActionState } from "react";
import { recordDonation, type ServiceState } from "@/actions/services";
import { Button } from "@/components/ui";
import { CRYPTO_METHODS } from "@/lib/constants";

type Method = { method: string; label: string };

const LABEL = "block text-[14px] font-medium text-ink mb-1.5";
const INPUT =
  "w-full px-3.5 border border-line-strong bg-card text-[16px] text-ink outline-none focus:border-ink";

export function DonationPledgeForm({ methods = CRYPTO_METHODS }: { methods?: readonly Method[] }) {
  const [state, action, pending] = useActionState<ServiceState, FormData>(recordDonation, null);

  return (
    <form action={action} className="space-y-5">
      {state?.ok && (
        <p className="border border-safe px-4 py-3 text-[15px] font-semibold text-safe">{state.message}</p>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Text label="Name (optional)" name="donorName" autoComplete="name" placeholder="Satoshi N." />
        <Text
          label="Email (optional)"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@email.com"
          hint="Only used to send a receipt / confirm your gift."
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className={LABEL}>Asset</span>
          <select name="cryptoMethod" defaultValue={methods[0]?.method} className={`${INPUT} h-12`}>
            {methods.map((m) => (
              <option key={m.method} value={m.method}>
                {m.label} · {m.method}
              </option>
            ))}
          </select>
        </label>
        <Text
          label="Amount in USD (optional)"
          name="amountUsd"
          type="number"
          inputMode="decimal"
          placeholder="100"
          hint="Estimated value at time of sending."
        />
      </div>

      <Text
        label="Transaction hash (optional)"
        name="txHash"
        placeholder="0x… / bc1…"
        hint="Paste it here after you send and we'll confirm on-chain faster."
      />

      <label className="block">
        <span className={LABEL}>Message (optional)</span>
        <textarea
          name="message"
          rows={3}
          maxLength={500}
          placeholder="Keep exposing them."
          className={`${INPUT} resize-y py-3 leading-[1.55]`}
        />
      </label>

      <label className="flex cursor-pointer items-start gap-2.5">
        <input
          type="checkbox"
          name="isAnonymous"
          className="mt-1 h-4 w-4 shrink-0 accent-ink"
        />
        <span className="text-[15px] leading-[1.5] text-body-2">
          List me as <strong className="font-semibold text-ink">Anonymous</strong> on the supporters wall.
        </span>
      </label>

      {state && !state.ok && state.error && (
        <p className="text-[14px] text-danger">{state.error}</p>
      )}

      <Button type="submit" variant="primary" size="lg" full disabled={pending}>
        {pending ? "Recording…" : "Record my pledge"}
      </Button>
      <p className="text-[13px] leading-[1.6] text-meta">
        Crypto only: no card processor, no middleman. Recording a pledge does not move funds; send
        from your own wallet using the address above.
      </p>
    </form>
  );
}

function Text({
  label,
  name,
  type = "text",
  autoComplete,
  placeholder,
  hint,
  inputMode,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
  hint?: string;
  inputMode?: "decimal" | "numeric" | "text";
}) {
  return (
    <label className="block">
      <span className={LABEL}>{label}</span>
      <input
        name={name}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        placeholder={placeholder}
        min={type === "number" ? "0" : undefined}
        step={type === "number" ? "any" : undefined}
        className={`${INPUT} h-12`}
      />
      {hint && <span className="mt-1.5 block text-[13px] text-meta">{hint}</span>}
    </label>
  );
}
