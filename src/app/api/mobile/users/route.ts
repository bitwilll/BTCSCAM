import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { PRIVILEGES as PV, ROLE_LABELS, type Role } from "@/lib/constants";
import { canManageRole, isRole } from "@/lib/rbac";
import { json, mobileAuth } from "@/lib/mobile";

/** Accounts, staff first. `?q=` searches name, username and email; `?role=` narrows to one role. */
export async function GET(request: NextRequest) {
  const auth = await mobileAuth([PV.USER_MANAGE, PV.USER_ASSIGN_ROLE]);
  if ("response" in auth) return auth.response;

  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  const role = request.nextUrl.searchParams.get("role") ?? "";

  const users = await prisma.user.findMany({
    where: {
      ...(isRole(role) ? { role } : {}),
      ...(q
        ? {
            OR: [
              { displayName: { contains: q, mode: "insensitive" as const } },
              { username: { contains: q, mode: "insensitive" as const } },
              { email: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    take: 200,
    select: {
      id: true,
      displayName: true,
      username: true,
      email: true,
      role: true,
      title: true,
      isActive: true,
      isBanned: true,
      createdAt: true,
    },
  });

  return json({
    ok: true,
    users: users.map((u) => ({
      ...u,
      createdAt: u.createdAt.toISOString(),
      roleLabel: ROLE_LABELS[u.role as Role] ?? u.role,
      // Whether the signed-in person may change this account at all.
      manageable: u.id !== auth.user.id && canManageRole(auth.user.role, u.role),
    })),
  });
}
