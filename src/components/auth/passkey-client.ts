import { startRegistration } from "@simplewebauthn/browser";

// The browser side of adding a passkey, shared by the profile page and the step shown
// right after sign-up. The server side is the two routes under /api/passkeys/register.

export type PasskeyResult = { ok: true } | { ok: false; error: string };

export async function addPasskey(name: string): Promise<PasskeyResult> {
  try {
    const asked = await fetch("/api/passkeys/register/options", { method: "POST" });
    const options = await asked.json();
    if (!asked.ok) throw new Error(options.error);

    const response = await startRegistration({ optionsJSON: options });

    const saved = await fetch("/api/passkeys/register/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ response, name: name.trim() || deviceLabel() }),
    });
    const result = await saved.json();
    if (!saved.ok) throw new Error(result.error);
    return { ok: true };
  } catch (e) {
    const kind = e instanceof Error ? e.name : "";
    return {
      ok: false,
      error:
        kind === "InvalidStateError"
          ? "This device already has a passkey for your account."
          : kind === "NotAllowedError" || kind === "AbortError"
            ? "No passkey was created."
            : (e instanceof Error && e.message) || "The passkey could not be added. Please try again.",
    };
  }
}

/** A plain label for a passkey whose owner did not name it, from the device in hand. */
export function deviceLabel(): string {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) return "Android device";
  if (/Macintosh|Mac OS X/.test(ua)) return "Mac";
  if (/Windows/.test(ua)) return "Windows PC";
  if (/CrOS/.test(ua)) return "Chromebook";
  if (/Linux/.test(ua)) return "Linux computer";
  return "Passkey";
}
