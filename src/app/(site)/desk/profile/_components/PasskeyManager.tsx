"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { removePasskey } from "@/actions/account";
import { addPasskey } from "@/components/auth/passkey-client";

// The "Passkeys" block on the profile page: what the person has, add one, remove one.

export type PasskeyRow = {
  id: string;
  name: string;
  added: string;
  lastUsed: string | null;
  synced: boolean;
};

const noop = () => () => {};
// Same shapes as Button in components/ui, for buttons that need an onClick.
const BTN =
  "inline-flex cursor-pointer items-center justify-center gap-2 border font-sans font-semibold disabled:cursor-not-allowed disabled:opacity-50";
const BTN_SM = `${BTN} min-h-9 px-3.5 py-1.5 text-[14px]`;
const BTN_LG = `${BTN} min-h-12 px-6 py-2.5 text-[16px]`;

export function PasskeyManager({ passkeys, limit }: { passkeys: PasskeyRow[]; limit: number }) {
  const router = useRouter();
  const supported = useSyncExternalStore(noop, browserSupportsWebAuthn, () => true);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [removing, startRemoving] = useTransition();

  async function add() {
    setBusy(true);
    setMessage(null);
    const result = await addPasskey(name);
    if (result.ok) {
      setName("");
      setMessage({ ok: true, text: "Passkey added. You can use it the next time you log in." });
      router.refresh();
    } else {
      setMessage({ ok: false, text: result.error });
    }
    setBusy(false);
  }

  function remove(id: string) {
    setMessage(null);
    startRemoving(async () => {
      const result = await removePasskey(id);
      setConfirming(null);
      setMessage(
        result.ok
          ? { ok: true, text: "Passkey removed. It can no longer be used to log in." }
          : { ok: false, text: result.error ?? "The passkey could not be removed." },
      );
      router.refresh();
    });
  }

  const full = passkeys.length >= limit;

  return (
    <section className="border border-rule bg-card p-6 sm:p-7" aria-labelledby="passkeys-heading">
      <div className="mb-5 border-b border-ink pb-2.5">
        <h2 id="passkeys-heading" className="font-display text-[22px] sm:text-[24px] text-ink">
          Passkeys
        </h2>
      </div>
      <p className="text-[16px] leading-[1.6] text-body-2" style={{ textWrap: "pretty" }}>
        A passkey lets you log in with your fingerprint, face or screen lock instead of typing a
        password. It only works on the real btcscam.com, so a lookalike site cannot trick you into
        handing it over. Your password keeps working alongside it.
      </p>

      {passkeys.length > 0 ? (
        <ul className="mt-5 border-t border-rule">
          {passkeys.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-rule py-4">
              <div className="min-w-0 flex-1">
                <div className="text-[16px] font-semibold text-ink [overflow-wrap:anywhere]">{p.name}</div>
                <div className="mt-0.5 text-[14px] leading-[1.5] text-meta">
                  Added {p.added} · {p.lastUsed ? `last used ${p.lastUsed}` : "not used yet"} ·{" "}
                  {p.synced ? "synced across your devices" : "kept on one device"}
                </div>
              </div>
              {confirming === p.id ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => remove(p.id)}
                    disabled={removing}
                    className={`${BTN_SM} border-danger bg-danger text-white hover:opacity-85`}
                  >
                    {removing ? "Removing…" : "Remove it"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirming(null)}
                    disabled={removing}
                    className={`${BTN_SM} border-ink bg-transparent text-ink hover:bg-ink hover:text-paper`}
                  >
                    Keep
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirming(p.id)}
                  className={`${BTN_SM} border-danger bg-transparent text-danger hover:bg-danger hover:text-white`}
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 border border-dashed border-line-strong bg-surface-dim px-4 py-3.5 text-[15px] text-meta">
          You have not added a passkey yet.
        </p>
      )}

      {!supported ? (
        <p className="mt-5 text-[15px] leading-[1.6] text-meta">
          This browser cannot create passkeys. Try a current version of Safari, Chrome, Edge or
          Firefox.
        </p>
      ) : full ? (
        <p className="mt-5 text-[15px] leading-[1.6] text-meta">
          You have {limit} passkeys, which is the most an account can hold. Remove one to add
          another.
        </p>
      ) : (
        <div className="mt-6 flex flex-wrap items-end gap-3">
          <label className="min-w-[200px] flex-1">
            <span className="mb-1.5 block text-[14px] font-medium text-ink">Name for this passkey</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              placeholder="e.g. iPhone, MacBook, YubiKey"
              className="w-full h-12 px-3.5 border border-line-strong bg-card text-[16px] text-ink outline-none placeholder:text-faint focus:border-ink"
            />
          </label>
          <button
            type="button"
            onClick={add}
            disabled={busy}
            className={`${BTN_LG} border-ink bg-transparent text-ink hover:bg-ink hover:text-paper`}
          >
            {busy ? "Waiting for your device…" : "Add a passkey"}
          </button>
        </div>
      )}

      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={`mt-4 text-[14px] leading-[1.5] ${message.ok ? "text-safe" : "text-danger"}`}
        >
          {message.text}
        </p>
      )}
    </section>
  );
}
