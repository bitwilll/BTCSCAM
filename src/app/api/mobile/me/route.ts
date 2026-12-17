import { ROLES, ROLE_LABELS, ORDER_STATUSES } from "@/lib/constants";
import { canAssignRole } from "@/lib/rbac";
import { json, mobileAuth, mobileUser } from "@/lib/mobile";

/** Who is signed in, and the vocabulary the app needs to draw its menus. */
export async function GET() {
  const auth = await mobileAuth();
  if ("response" in auth) return auth.response;
  return json({
    ok: true,
    user: mobileUser(auth.user),
    roles: ROLES.map((r) => ({
      value: r,
      label: ROLE_LABELS[r],
      assignable: canAssignRole(auth.user.role, r),
    })),
    orderStatuses: ORDER_STATUSES,
  });
}
