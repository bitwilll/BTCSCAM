import "server-only";
import { fingerprint, readScoped, signScoped } from "./auth";

// Password rules, and the one-time link a staff member can create so that someone who
// cannot log in is able to choose a new password.

export const PASSWORD_MIN = 8;
const PASSWORD_MAX = 200;

/** Why a new password is not acceptable, or null when it is. */
export function passwordProblem(password: string): string | null {
  if (password.length < PASSWORD_MIN) return `Password must be at least ${PASSWORD_MIN} characters.`;
  if (password.length > PASSWORD_MAX) return `Password must be ${PASSWORD_MAX} characters or fewer.`;
  return null;
}

// ─── Reset links ────────────────────────────────────────────────────────────
// The link carries a signed token: whose password it is for, and a keyed fingerprint
// of the password that account had when the link was made. Changing the password
// changes the fingerprint, so a link works exactly once and every other outstanding
// link for that account dies with it. Nothing has to be stored to make that true.

const RESET_AUDIENCE = "password-reset";
export const RESET_HOURS = 24;

export async function signResetToken(user: { id: string; passwordHash: string }): Promise<string> {
  return signScoped(
    RESET_AUDIENCE,
    { uid: user.id, pw: fingerprint(user.passwordHash) },
    RESET_HOURS * 3600,
  );
}

/** Who a reset token is for, if it is genuine and has not expired. */
export async function readResetToken(
  token: string,
): Promise<{ userId: string; stamp: string } | null> {
  const payload = await readScoped(RESET_AUDIENCE, token);
  if (!payload || typeof payload.uid !== "string" || typeof payload.pw !== "string") return null;
  return { userId: payload.uid, stamp: payload.pw };
}

/** True while the account still has the password the token was made against. */
export function resetStillValid(stamp: string, passwordHash: string): boolean {
  return stamp === fingerprint(passwordHash);
}
