import { verifyAuthenticationResponse } from "@simplewebauthn/server";
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { prisma } from "@/lib/db";
import { createSession, safeNext } from "@/lib/auth";
import { toStrArray } from "@/lib/format";
import { NOT_AVAILABLE, fail, fromBase64Url, relyingParty, takeChallenge } from "@/lib/passkeys";

const REJECTED = "That passkey was not accepted. Try again, or log in with your password.";

// Step 2 of signing in with a passkey: check the signature against the stored public
// key, then start the same session a password login would.
export async function POST(req: Request) {
  const rp = relyingParty(req);
  if (!rp) return fail(400, NOT_AVAILABLE);

  const pending = await takeChallenge("login");
  if (!pending) return fail(400, "That request expired. Please try again.");

  const body = (await req.json().catch(() => null)) as {
    response?: AuthenticationResponseJSON;
    next?: unknown;
  } | null;
  const response = body?.response;
  if (!response || typeof response.id !== "string") return fail(400, "Nothing was sent to check.");

  const passkey = await prisma.passkey.findUnique({
    where: { id: response.id },
    include: { user: { select: { id: true, isActive: true, isBanned: true } } },
  });
  if (!passkey) return fail(400, REJECTED);
  // One challenge, one login: it must be newer than this passkey's last use.
  if (passkey.lastUsedAt && pending.issuedAt <= passkey.lastUsedAt)
    return fail(400, "That request expired. Please try again.");

  let result;
  try {
    result = await verifyAuthenticationResponse({
      response,
      expectedChallenge: pending.challenge,
      expectedOrigin: rp.origin,
      expectedRPID: rp.rpID,
      credential: {
        id: passkey.id,
        publicKey: fromBase64Url(passkey.publicKey),
        counter: Number(passkey.counter),
        transports: toStrArray(passkey.transports),
      },
      requireUserVerification: true,
    });
  } catch {
    return fail(400, REJECTED);
  }
  if (!result.verified) return fail(400, REJECTED);

  if (passkey.user.isBanned) return fail(403, "This account has been suspended.");
  if (!passkey.user.isActive) return fail(403, "This account is inactive.");

  // Record the use, and only if nobody else has used this passkey since the challenge
  // was issued. Two copies of the same answer arriving together cannot both get in.
  const recorded = await prisma.passkey.updateMany({
    where: {
      id: passkey.id,
      OR: [{ lastUsedAt: null }, { lastUsedAt: { lt: pending.issuedAt } }],
    },
    data: {
      counter: BigInt(result.authenticationInfo.newCounter),
      backedUp: result.authenticationInfo.credentialBackedUp,
      lastUsedAt: new Date(),
    },
  });
  if (recorded.count !== 1) return fail(400, "That request expired. Please try again.");

  await createSession(passkey.user.id);
  return Response.json({ ok: true, redirect: safeNext(typeof body?.next === "string" ? body.next : "") });
}
