import "server-only";
import { cookies } from "next/headers";
import { readScoped, signScoped } from "./auth";

// Passkey (WebAuthn) plumbing shared by the four routes under /api/passkeys.
//
// A passkey is bound to one site name, the "relying party ID". The browser refuses to
// use it anywhere else, which is what makes it immune to lookalike domains. So the
// name below must be the site's real host and must not change once people have
// registered passkeys: a passkey made for one name does not work for another.

export const RP_NAME = "BTCSCAM.COM";
const RP_ID = "btcscam.com";
const SITE_ORIGINS = ["https://btcscam.com"]; // www redirects here
export const MAX_PASSKEYS = 10;

export type RelyingParty = { rpID: string; origin: string };

/**
 * The relying party for this request, or null when passkeys cannot work on the address
 * it came from (a preview deployment, an IP address). It is taken from the Origin
 * header, which browsers always send on a POST, so this is also the check that the
 * request really comes from one of our own pages.
 */
export function relyingParty(req: Request): RelyingParty | null {
  const header = req.headers.get("origin");
  if (!header) return null;
  let url: URL;
  try {
    url = new URL(header);
  } catch {
    return null;
  }
  if (SITE_ORIGINS.includes(url.origin)) return { rpID: RP_ID, origin: url.origin };
  // `next dev` on this machine. WebAuthn treats http://localhost as a secure context.
  if (process.env.NODE_ENV !== "production" && url.hostname === "localhost")
    return { rpID: "localhost", origin: url.origin };
  return null;
}

// ─── Challenge ──────────────────────────────────────────────────────────────
// The random challenge the authenticator has to sign is kept between the "options"
// request and the "verify" request in a signed, HTTP-only cookie that lives for five
// minutes and is deleted as soon as it is read. Deleting a cookie only binds an honest
// browser, so the login route also refuses any challenge issued before the passkey was
// last used (see login/verify): a captured cookie and answer cannot be played back.

const CHALLENGE_COOKIE = "btcscam_passkey";
const CHALLENGE_AUDIENCE = "passkey-challenge";
const CHALLENGE_TTL = 300;

type Purpose = "register" | "login";

export async function rememberChallenge(
  purpose: Purpose,
  challenge: string,
  userId?: string,
): Promise<void> {
  const token = await signScoped(
    CHALLENGE_AUDIENCE,
    // `at` is the issue time in milliseconds; the token's own `iat` only has seconds.
    { purpose, challenge, at: String(Date.now()), ...(userId ? { uid: userId } : {}) },
    CHALLENGE_TTL,
  );
  const jar = await cookies();
  jar.set(CHALLENGE_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/api/passkeys",
    maxAge: CHALLENGE_TTL,
  });
}

/** Read the pending challenge and forget it. Null when missing, expired or for another purpose. */
export async function takeChallenge(
  purpose: Purpose,
): Promise<{ challenge: string; userId: string | null; issuedAt: Date } | null> {
  const jar = await cookies();
  const token = jar.get(CHALLENGE_COOKIE)?.value;
  jar.delete({ name: CHALLENGE_COOKIE, path: "/api/passkeys" });
  if (!token) return null;
  const payload = await readScoped(CHALLENGE_AUDIENCE, token);
  if (!payload || payload.purpose !== purpose || typeof payload.challenge !== "string") return null;
  const at = typeof payload.at === "string" ? Number(payload.at) : NaN;
  if (!Number.isFinite(at)) return null;
  return {
    challenge: payload.challenge,
    userId: typeof payload.uid === "string" ? payload.uid : null,
    issuedAt: new Date(at),
  };
}

// ─── Small helpers ──────────────────────────────────────────────────────────

export function fail(status: number, error: string): Response {
  return Response.json({ error }, { status });
}

export const NOT_AVAILABLE = "Passkeys are not available on this address.";

export function toBase64Url(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64url");
}

export function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const b = Buffer.from(text, "base64url");
  const out = new Uint8Array(new ArrayBuffer(b.length));
  out.set(b);
  return out;
}

/** The label a user typed for a passkey, tidied; a plain default when they left it empty. */
export function passkeyName(input: unknown): string {
  const s = typeof input === "string" ? input.replace(/\s+/g, " ").trim().slice(0, 40) : "";
  return s || "Passkey";
}
