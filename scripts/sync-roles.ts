import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

// One-time grant of the Super Admin role.
//
// Nobody can be made a super admin from the admin panel until a super admin exists, so
// the first ones are named here, through a private setting on the hosting provider:
//
//   SUPER_ADMIN_EMAILS   comma-separated account email addresses
//   SUPER_ADMIN_RUN      optional label; change it to apply the same list once more
//
// The addresses are deliberately NOT in this repository, which is public.
//
// The grant runs ONCE for a given list. At that moment every account in the list that
// already exists becomes a super admin; an address with no account is reported and
// skipped. The script then records that this list has been handled and does nothing
// on later builds, so:
//   • a super admin who is demoted in the admin panel stays demoted, and
//   • an account registered LATER under one of these addresses gets nothing. That
//     matters because sign-up does not verify email addresses: without this rule,
//     anyone could register a listed address that was still unclaimed and be promoted.
// To run it again (for example after a missing account has been created), change the
// list, or keep the list and give SUPER_ADMIN_RUN a new value. Either counts as new.
//
// An account that still has the development password from prisma/seed.ts is never
// promoted: that file is public, so such an account is open to anyone who reads it.
// While it is at it, the run also reports any other staff account still on that
// password. It only reports them; it does not change them.
//
// Results go to the build log with the addresses masked, and each promotion is
// written to the audit log. A failure is logged and never fails the build.
//
// Runs as part of the Vercel production build (see vercel.json).

const ROLE = "superadmin";
const MARKER = "superadmin.grant";

/** The shared password prisma/seed.ts gives the accounts it creates, read from that file. */
function seedPassword(): string | null {
  try {
    const seed = readFileSync(join(process.cwd(), "prisma", "seed.ts"), "utf8");
    return seed.match(/const DEV_PASSWORD = "([^"]+)"/)?.[1] ?? null;
  } catch {
    return null;
  }
}

const mask = (email: string) => {
  const [name, domain = ""] = email.split("@");
  return `${name.slice(0, 1)}${"•".repeat(Math.max(name.length - 2, 1))}${name.slice(-1)}@${domain}`;
};

async function main() {
  const list = [
    ...new Set(
      (process.env.SUPER_ADMIN_EMAILS ?? "")
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    ),
  ].sort();
  if (!list.length) {
    console.log("sync-roles: SUPER_ADMIN_EMAILS is not set, nothing to do.");
    return;
  }
  if (!process.env.DATABASE_URL) {
    console.log("sync-roles: no DATABASE_URL, skipping.");
    return;
  }
  if (process.env.VERCEL && process.env.VERCEL_ENV !== "production") {
    console.log("sync-roles: not a production deployment, skipping.");
    return;
  }

  const run = (process.env.SUPER_ADMIN_RUN ?? "").trim();
  const fingerprint = createHash("sha256")
    .update(list.join(",") + (run ? `|${run}` : ""))
    .digest("hex")
    .slice(0, 16);
  const prisma = new PrismaClient();
  try {
    const done = await prisma.siteSetting.findUnique({ where: { key: MARKER } });
    if (done?.value.startsWith(`${fingerprint}:`)) {
      console.log("sync-roles: this list was already handled, nothing to do. (Set SUPER_ADMIN_RUN to a new value to apply it again.)");
      return;
    }

    const known = seedPassword();
    if (!known) console.log("sync-roles: could not read the seed password, so that check is skipped.");

    let promoted = 0;
    for (const email of list) {
      const user = await prisma.user.findUnique({
        where: { email },
        select: { id: true, role: true, createdAt: true, displayName: true, passwordHash: true },
      });
      if (!user) {
        console.log(`sync-roles: ${mask(email)}: no account with this address, skipped.`);
        continue;
      }
      const since = user.createdAt.toISOString().slice(0, 10);
      if (user.role === ROLE) {
        console.log(`sync-roles: ${mask(email)}: already a super admin (account from ${since}).`);
        continue;
      }
      if (known && (await bcrypt.compare(known, user.passwordHash))) {
        console.log(
          `sync-roles: ${mask(email)}: NOT promoted. This account still has the development password from prisma/seed.ts, which is public. Give it a new password first.`,
        );
        continue;
      }
      await prisma.user.update({ where: { id: user.id }, data: { role: ROLE } });
      await prisma.auditLog.create({
        data: {
          action: "user.role_change",
          targetType: "user",
          targetId: user.id,
          meta: { from: user.role, to: ROLE, targetName: user.displayName, by: "deploy: SUPER_ADMIN_EMAILS" },
        },
      });
      promoted++;
      console.log(`sync-roles: ${mask(email)}: ${user.role} → super admin (account from ${since}).`);
    }

    if (known) {
      const staff = await prisma.user.findMany({
        where: { role: { not: "member" } },
        select: { username: true, role: true, passwordHash: true },
      });
      const open: string[] = [];
      for (const s of staff)
        if (await bcrypt.compare(known, s.passwordHash)) open.push(`${s.username} (${s.role})`);
      console.log(
        open.length
          ? `sync-roles: WARNING: ${open.length} of ${staff.length} staff accounts still have the public development password: ${open.join(", ")}.`
          : `sync-roles: none of the ${staff.length} staff accounts has the public development password.`,
      );
    }

    const value = `${fingerprint}:${new Date().toISOString()}`;
    await prisma.siteSetting.upsert({
      where: { key: MARKER },
      update: { value },
      create: { key: MARKER, value },
    });
    console.log(`sync-roles: ${promoted} of ${list.length} promoted. This list will not be applied again.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error("sync-roles: failed, continuing the build.", e);
});
