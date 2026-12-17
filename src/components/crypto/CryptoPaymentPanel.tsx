"use client";

import { useState } from "react";
import { Tag } from "@/components/ui";
import { CopyButton } from "./CopyButton";

export type WalletView = {
  method: string;
  label: string;
  network: string;
  address: string;
  memo?: string | null;
  qrSvg: string;
  /** No receiving address has been published for this method yet. */
  pending?: boolean;
};

export function CryptoPaymentPanel({ wallets }: { wallets: WalletView[] }) {
  const [active, setActive] = useState(wallets[0]?.method ?? "");
  const w = wallets.find((x) => x.method === active) ?? wallets[0];
  if (!w) return <p className="text-[15px] text-meta">No payment methods configured.</p>;

  return (
    <div className="border border-rule bg-card">
      {/* Asset tabs */}
      <div
        className="flex flex-wrap gap-2 border-b border-rule bg-surface-dim p-3"
        role="tablist"
        aria-label="Asset"
      >
        {wallets.map((x) => (
          <button
            key={x.method}
            type="button"
            role="tab"
            aria-selected={x.method === active}
            onClick={() => setActive(x.method)}
            className={`min-h-11 cursor-pointer border px-4 py-2 text-[14px] font-semibold ${
              x.method === active
                ? "border-ink bg-ink text-paper"
                : `border-rule bg-card hover:border-ink hover:text-ink ${
                    x.pending ? "text-faint" : "text-body-2"
                  }`
            }`}
          >
            {x.method}
          </button>
        ))}
      </div>

      {w.pending ? (
        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-display text-[24px] text-ink">{w.label}</span>
            <Tag tone="outline">{w.method}</Tag>
          </div>
          <p className="mt-3 max-w-[56ch] text-[16px] leading-[1.6] text-body-2">
            No {w.label} address has been published yet. Please do not send {w.method} to any
            address that claims to be ours. Choose another asset above for now.
          </p>
        </div>
      ) : (
        <div className="grid items-start gap-6 p-5 sm:grid-cols-[176px_minmax(0,1fr)] sm:p-6">
          <div
            role="img"
            aria-label={`QR code for the ${w.label} address`}
            className="mx-auto h-[176px] w-[176px] border border-rule bg-white p-2 sm:mx-0 [&_svg]:h-full [&_svg]:w-full"
            dangerouslySetInnerHTML={{ __html: w.qrSvg }}
          />
          <div className="min-w-0">
            {/* What to send, and over which network */}
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-display text-[24px] text-ink">{w.label}</span>
              <Tag tone="outline">{w.method}</Tag>
            </div>
            <div className="mt-1.5 text-[15px] text-body-2">
              Network: <strong className="font-semibold text-ink">{w.network}</strong>
            </div>

            <div className="mt-4 border border-rule bg-surface-dim p-4">
              <div className="kicker text-meta">Send to address</div>
              <div className="mono mt-1.5 break-all text-[15px] leading-[1.5] text-ink">{w.address}</div>
              {w.memo && (
                <div className="mt-3 text-[14px] font-semibold text-danger">
                  Destination tag / memo required:{" "}
                  <span className="mono break-all text-ink">{w.memo}</span>
                </div>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <CopyButton value={w.address} label="Copy address" />
                {w.memo && <CopyButton value={w.memo} label="Copy memo" />}
              </div>
            </div>

            <p className="mt-4 bg-warn px-3.5 py-3 text-[14px] leading-[1.55] text-warn-fg">
              Send only <strong className="font-bold">{w.method}</strong> over{" "}
              <strong className="font-bold">{w.network}</strong>. Other assets/networks will be lost.
            </p>
            <p className="mt-3 text-[14px] leading-[1.55] text-meta">
              After sending, record the transaction below so we can confirm it.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
