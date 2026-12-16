import { verifyRegistrationResponse } from "@simplewebauthn/server";
import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import {
  MAX_PASSKEYS,
  NOT_AVAILABLE,
  fail,
  passkeyName,
  relyingParty,
  takeChallenge,
  toBase64Url,
} from "@/lib/passkeys";

// Step 2 of adding a passkey: check what the browser created and store the public key.
export async function POST(req: Request) {
  const rp = relyingParty(req);
  if (!rp) return fail(400, NOT_AVAILABLE);
  const user = await getSession();
  if (!user) return fail(401, "Log in first, then add a passkey.");
  if (user.isBanned) return fail(403, "This account has been suspended.");

  const pending = await takeChallenge("register");
  if (!pending || pending.userId !== user.id)
    return fail(400, "That request expired. Please try again.");

  const body = (await req.json().catch(() => null)) as {
    response?: RegistrationResponseJSON;
    name?: unknown;
  } | null;
  if (!body?.response) return fail(400, "Nothing was sent to check.");

  let result;
  try {
    result = await verifyRegistrationResponse({
      response: body.response,
      expectedChallenge: pending.challenge,
      expectedOrigin: rp.origin,
      expectedRPID: rp.rpID,
      requireUserVerification: true,
    });
  } catch {
    return fail(400, "That passkey could not be verified.");
  }
  if (!result.verified) return fail(400, "That passkey could not be verified.");

  const { credential, credentialDeviceType, credentialBackedUp } = result.registrationInfo;

  if ((await prisma.passkey.count({ where: { userId: user.id } })) >= MAX_PASSKEYS)
    return fail(400, `You already have ${MAX_PASSKEYS} passkeys. Remove one before adding another.`);
  if (await prisma.passkey.findUnique({ where: { id: credential.id }, select: { id: true } }))
    return fail(409, "That passkey is already registered.");

  const name = passkeyName(body.name);
  await prisma.passkey.create({
    data: {
      id: credential.id,
      userId: user.id,
      publicKey: toBase64Url(credential.publicKey),
      counter: BigInt(credential.counter),
      transports: credential.transports ?? [],
      deviceType: credentialDeviceType,
      backedUp: credentialBackedUp,
      name,
    },
  });
  await prisma.auditLog.create({
    data: { actorId: user.id, action: "passkey.add", targetType: "user", targetId: user.id, meta: { name } },
  });

  revalidatePath("/desk/profile");
  return Response.json({ ok: true });
}
