import { generateRegistrationOptions } from "@simplewebauthn/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { toStrArray } from "@/lib/format";
import {
  MAX_PASSKEYS,
  NOT_AVAILABLE,
  RP_NAME,
  fail,
  relyingParty,
  rememberChallenge,
} from "@/lib/passkeys";

// Step 1 of adding a passkey: the signed-in user asks for the options their browser
// needs to create one.
export async function POST(req: Request) {
  const rp = relyingParty(req);
  if (!rp) return fail(400, NOT_AVAILABLE);
  const user = await getSession();
  if (!user) return fail(401, "Log in first, then add a passkey.");
  if (user.isBanned) return fail(403, "This account has been suspended.");

  const existing = await prisma.passkey.findMany({
    where: { userId: user.id },
    select: { id: true, transports: true },
  });
  if (existing.length >= MAX_PASSKEYS)
    return fail(400, `You already have ${MAX_PASSKEYS} passkeys. Remove one before adding another.`);

  const options = await generateRegistrationOptions({
    rpName: RP_NAME,
    rpID: rp.rpID,
    userName: user.email,
    userDisplayName: user.displayName,
    userID: new TextEncoder().encode(user.id),
    attestationType: "none",
    // Stops the same device registering twice.
    excludeCredentials: existing.map((p) => ({ id: p.id, transports: toStrArray(p.transports) })),
    // "required" resident key = a real passkey: it can sign in without a username.
    authenticatorSelection: { residentKey: "required", userVerification: "required" },
  });

  await rememberChallenge("register", options.challenge, user.id);
  return Response.json(options);
}
