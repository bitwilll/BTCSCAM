"use client";

import { useActionState } from "react";
import { placeOrder, type CheckoutState } from "@/actions/store";
import { CRYPTO_METHODS } from "@/lib/constants";
import { Button } from "@/components/ui";

type Method = { method: string; label: string; network: string };

const LEGEND = "mb-5 w-full border-b border-ink pb-2.5 font-display text-[22px] text-ink";
const LABEL = "block text-[14px] font-medium text-ink mb-1.5";
const INPUT =
  "w-full h-12 px-3.5 border border-line-strong bg-card text-[16px] text-ink outline-none focus:border-ink";
const HELP = "block text-[13px] text-meta mt-1.5";

export function CheckoutForm({
  defaultEmail,
  methods = CRYPTO_METHODS,
}: {
  defaultEmail: string;
  methods?: readonly Method[];
}) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrder, null);

  return (
    <form action={action}>
      <fieldset className="space-y-5">
        <legend className={LEGEND}>Shipping details</legend>
        <Field label="Full name" name="name" autoComplete="name" />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={defaultEmail}
          hint="We send order updates and payment confirmation here."
        />
        <Field label="Street address" name="address" autoComplete="street-address" />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="City" name="city" autoComplete="address-level2" />
          <Field label="Postal / ZIP code" name="zip" autoComplete="postal-code" />
        </div>
        <Field label="Country" name="country" autoComplete="country-name" />
      </fieldset>

      <fieldset className="mt-12">
        <legend className={LEGEND}>Payment method</legend>
        <label className="block">
          <span className={LABEL}>Pay with</span>
          <select
            name="cryptoMethod"
            defaultValue={methods[0]?.method}
            required
            className={INPUT}
          >
            {methods.map((m) => (
              <option key={m.method} value={m.method}>
                {m.label} ({m.method}) — {m.network}
              </option>
            ))}
          </select>
          <span className={HELP}>
            You&apos;ll get the exact wallet address and QR code on the next screen.
          </span>
        </label>
      </fieldset>

      {state?.error && <p className="mt-6 text-[14px] text-danger">{state.error}</p>}

      <div className="mt-8">
        <Button type="submit" variant="primary" size="lg" full disabled={pending}>
          {pending ? "Placing order…" : "Place order and get payment address"}
        </Button>
        <p className="mt-3 text-center text-[13px] text-meta">
          No charge is taken now · You send crypto after the order is created
        </p>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  autoComplete,
  defaultValue,
  hint,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  defaultValue?: string;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className={LABEL}>{label}</span>
      <input
        name={name}
        type={type}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        required
        className={INPUT}
      />
      {hint && <span className={HELP}>{hint}</span>}
    </label>
  );
}
