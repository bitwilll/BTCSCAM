import { setUserActive, setUserBan, setUserRole } from "@/actions/admin-users";
import { PRIVILEGES as PV } from "@/lib/constants";
import { can } from "@/lib/rbac";
import { json, jsonError, mobileAuth, readBody } from "@/lib/mobile";

/**
 * Change an account: `{role}`, `{banned}` or `{active}`. Each goes through the same
 * action the site's admin pages use, so the rank rules and the audit log are the same.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await mobileAuth([PV.USER_MANAGE, PV.USER_ASSIGN_ROLE, PV.USER_BAN]);
  if ("response" in auth) return auth.response;
  const { user } = auth;
  const { id } = await params;
  const body = await readBody(request);
  const denied = () => jsonError("You do not have permission for this.", 403);

  // The actions below redirect when a privilege is missing, so each is checked first.
  if (typeof body.role === "string") {
    if (!can(user, PV.USER_ASSIGN_ROLE)) return denied();
    const r = await setUserRole(id, body.role);
    return r.ok ? json(r) : jsonError(r.error ?? "Could not change the role.", 400);
  }
  if (typeof body.banned === "boolean") {
    if (!can(user, PV.USER_BAN)) return denied();
    const r = await setUserBan(id, body.banned);
    return r.ok ? json(r) : jsonError(r.error ?? "Could not update the account.", 400);
  }
  if (typeof body.active === "boolean") {
    if (!can(user, PV.USER_MANAGE)) return denied();
    const r = await setUserActive(id, body.active);
    return r.ok ? json(r) : jsonError(r.error ?? "Could not update the account.", 400);
  }
  return jsonError("Nothing to change.", 400);
}
