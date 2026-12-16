"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { browserSupportsWebAuthn, startRegistration } from "@simplewebauthn/browser";
import { removePasskey } from "@/actions/account";

// The "Passkeys" block on the profile page: what the person has, add one, remove one.

export type PasskeyRow = {
  id: string;
  name: string;
  added: string;
  lastUsed: string | null;
  synced: boolean;
};

const noop = () => () => {};
const BTN =
  "inline-flex cursor-pointer items-center justify-center gap-2 px-4 py-2.5 font-sans text-[14px] font-bold uppercase tracking-[.05em] disabled:cursor-not-allowed disabled:opacity-50";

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
    try {
      const asked = await fetch("/api/passkeys/register/options", { method: "POST" });
      const options = await asked.json();
      if (!asked.ok) throw new Error(options.error);

      const response = await startRegistration({ optionsJSON: options });

      const saved = await fetch("/api/passkeys/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response, name }),
      });
      const result = await saved.json();
      if (!saved.ok) throw new Error(result.error);

      setName("");
      setMessage({ ok: true, text: "Passkey added. You can use it the next time you log in." });
      router.refresh();
    } catch (e) {
      const kind = e instanceof Error ? e.name : "";
      setMessage({
        ok: false,
        text:
          kind === "InvalidStateError"
            ? "This device already has a passkey for your account."
            : kind === "NotAllowedError" || kind === "AbortError"
              ? "No passkey was created."
              : (e instanceof Error && e.message) || "The passkey could not be added. Please try again.",
      });
    } finally {
      setBusy(false);
    }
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
    <section className="mt-12" aria-labelledby="passkeys-heading">
      <div className="flex items-center gap-[18px]">
        <h2 id="passkeys-heading" className="kicker text-ink">
          Passkeys
        </h2>
        <div className="flex-1 border-t border-ink" />
      </div>
      <p className="mt-4 text-[16px] leading-[1.6] text-body-2" style={{ textWrap: "pretty" }}>
        A passkey lets you log in with your fingerprint, face or screen lock instead of typing a
        password. It only works on the real btcscam.com, so a lookalike site cannot trick you into
        handing it over. Your password keeps working alongside it.
      </p>

      {passkeys.length > 0 ? (
        <ul className="mt-5 border-t border-rule">
          {passkeys.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-rule py-4">
              <div className="min-w-0 flex-1">
                <div className="text-[16px] font-bold text-ink [overflow-wrap:anywhere]">{p.name}</div>
                <div className="mt-1 text-[14px] leading-[1.5] text-meta">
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
                    className={`${BTN} border border-danger bg-danger text-white hover:opacity-85`}
                  >
                    {removing ? "Removing…" : "Remove it"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirming(null)}
                    disabled={removing}
                    className={`${BTN} border border-ink bg-transparent text-ink hover:bg-ink hover:text-paper`}
                  >
                    Keep
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirming(p.id)}
                  className={`${BTN} border border-danger bg-transparent text-danger hover:bg-danger hover:text-white`}
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 border border-dashed border-line-strong p-4 text-[16px] text-meta">
          You have not added a passkey yet.
        </p>
      )}

      {!supported ? (
        <p className="mt-5 text-[16px] leading-[1.6] text-body-2">
          This browser cannot create passkeys. Try a current version of Safari, Chrome, Edge or
          Firefox.
        </p>
      ) : full ? (
        <p className="mt-5 text-[16px] leading-[1.6] text-body-2">
          You have {limit} passkeys, which is the most an account can hold. Remove one to add
          another.
        </p>
      ) : (
        <div className="mt-6 flex flex-wrap items-end gap-3">
          <label className="min-w-[200px] flex-1">
            <span className="kicker mb-2 block">Name for this passkey</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              placeholder="e.g. iPhone, MacBook, YubiKey"
              className="w-full border border-ink bg-paper px-3.5 py-3 font-sans text-[16px] placeholder:text-faint focus:bg-card focus:outline-none"
            />
          </label>
          <button
            type="button"
            onClick={add}
            disabled={busy}
            className={`${BTN} border border-ink bg-ink py-[13px] text-paper hover:bg-action-hover`}
          >
            {busy ? "Waiting for your device…" : "Add a passkey"}
          </button>
        </div>
      )}

      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={`mt-4 text-[14px] font-bold leading-[1.5] ${message.ok ? "text-safe" : "text-danger"}`}
        >
          {message.text}
        </p>
      )}
    </section>
  );
}
