import { prisma } from "@/lib/db";
import { signSession, verifyPassword } from "@/lib/auth";
import { effectivePrivileges } from "@/lib/rbac";
import { ROLE_LABELS, type Role } from "@/lib/constants";
import { APP_PRIVILEGES, json, jsonError, readBody } from "@/lib/mobile";

// Sign-in for the Android admin app. The same check as the site's login form, but the
// session token is handed back in the reply instead of being set as a cookie, and only
// accounts that can do something in the app are let in.

export async function POST(request: Request) {
  const body = await readBody(request);
  const identifier = String(body.identifier ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!identifier || !password) return jsonError("Enter your email or username and password.", 400);

  const user = await prisma.user.findFirst({
    where: { OR: [{ email: identifier }, { username: identifier }] },
  });
  if (!user || !(await verifyPassword(password, user.passwordHash)))
    return jsonError("Invalid credentials.", 401);
  if (user.isBanned) return jsonError("This account has been suspended.", 403);
  if (!user.isActive) return jsonError("This account is inactive.", 403);

  const privileges = effectivePrivileges(user.role, user.extraPrivileges, user.revokedPrivileges);
  if (!APP_PRIVILEGES.some((p) => privileges.includes(p)))
    return jsonError("This app is for store, user and content staff only.", 403);

  await prisma.auditLog.create({
    data: { actorId: user.id, action: "user.app_login", targetType: "user", targetId: user.id },
  });

  return json({
    ok: true,
    token: await signSession(user.id),
    user: {
      id: user.id,
      displayName: user.displayName,
      username: user.username,
      email: user.email,
      role: user.role,
      roleLabel: ROLE_LABELS[user.role as Role] ?? user.role,
      privileges,
    },
  });
}
