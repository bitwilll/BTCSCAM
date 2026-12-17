import "server-only";
import { getSession } from "./auth";
import { canAny } from "./rbac";
import type { SessionUser } from "./rbac";
import { PRIVILEGES as PV, ROLE_LABELS, type Privilege, type Role } from "./constants";

// Shared by the routes under /api/mobile, which the Android admin app talks to.
// Every one of them answers in JSON and reads the session from an Authorization
// header (see getSession), so nothing here redirects to a login page.

const NO_STORE = { "Cache-Control": "private, no-store" };

/** What lets an account into the admin app at all. */
export const APP_PRIVILEGES: Privilege[] = [
  PV.ORDER_MANAGE,
  PV.USER_MANAGE,
  PV.USER_ASSIGN_ROLE,
  PV.ARTICLE_PUBLISH,
];

export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: NO_STORE });
}

export function jsonError(error: string, status: number): Response {
  return json({ ok: false, error }, status);
}

/** The signed-in user, provided they hold at least one of `privileges`; otherwise the reply to send. */
export async function mobileAuth(
  privileges: Privilege[] = APP_PRIVILEGES,
): Promise<{ user: SessionUser } | { response: Response }> {
  const user = await getSession();
  if (!user) return { response: jsonError("Sign in again.", 401) };
  if (user.isBanned) return { response: jsonError("This account has been suspended.", 401) };
  if (!canAny(user, privileges))
    return { response: jsonError("You do not have permission for this.", 403) };
  return { user };
}

export async function readBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await request.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function mobileUser(user: SessionUser) {
  return {
    id: user.id,
    displayName: user.displayName,
    username: user.username,
    email: user.email,
    role: user.role,
    roleLabel: ROLE_LABELS[user.role as Role] ?? user.role,
    privileges: user.privileges,
  };
}
