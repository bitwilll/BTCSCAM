import { generateAuthenticationOptions } from "@simplewebauthn/server";
import { NOT_AVAILABLE, fail, relyingParty, rememberChallenge } from "@/lib/passkeys";

// Step 1 of signing in with a passkey. No username is asked for: the browser offers
// the passkeys it holds for this site and the chosen one says whose it is.
export async function POST(req: Request) {
  const rp = relyingParty(req);
  if (!rp) return fail(400, NOT_AVAILABLE);

  const options = await generateAuthenticationOptions({
    rpID: rp.rpID,
    userVerification: "required",
  });
  await rememberChallenge("login", options.challenge);
  return Response.json(options);
}
