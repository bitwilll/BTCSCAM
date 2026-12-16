import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { seedPassword } from "./seed-password";

// Locks staff accounts that still have the development password.
//
// `pnpm db:seed` creates the newsroom accounts (editors, the manager, copywriters,
// contributors) with one shared password, and prisma/seed.ts is public. On a live
// site that makes those accounts open to anyone who reads the repository.
//
// For every account with a staff role (anything above "member") that still has that
// password, this script:
//   • replaces the password with a random one that nobody knows,
//   • closes every session already open on the account (see sessionsValidAfter in
//     src/lib/auth.ts), so someone who had already logged in is thrown out, and
//   • removes any passkeys on it, which could only have been added with that login.
// The account itself, its role, its bylines and its articles are left as they are.
//
// There is no password reset on the site yet, so a locked account stays locked until
// someone with database access gives it a new password. Member accounts created by the
// seed are reported but left alone.
//
// It changes nothing once no account is on the development password, so it is safe on
// every build. A failure is logged and never fails the build.
//
// Runs as part of the Vercel production build (see vercel.json), after sync-schema.

async function main() {
  if (!process.env.DATABASE_URL) {
    console.log("lock-seed-passwords: no DATABASE_URL, skipping.");
    return;
  }
  if (process.env.VERCEL && process.env.VERCEL_ENV !== "production") {
    console.log("lock-seed-passwords: not a production deployment, skipping.");
    return;
  }
  // The development password is what local sign-in uses, so never lock a local database.
  if (!process.env.VERCEL && !process.argv.includes("--force")) {
    console.log("lock-seed-passwords: not on the hosting provider, skipping (pass --force to run).");
    return;
  }
  const known = seedPassword();
  if (!known) {
    console.log("lock-seed-passwords: could not read the development password from prisma/seed.ts, nothing checked.");
    return;
  }

  const prisma = new PrismaClient();
  try {
    // Every staff account, plus the seed's own member accounts (they all have an
    // @btcscam.com address). That keeps the check to a handful of rows however many
    // members have signed up.
    const accounts = await prisma.user.findMany({
      where: { OR: [{ role: { not: "member" } }, { email: { endsWith: "@btcscam.com" } }] },
      select: { id: true, username: true, role: true, displayName: true, passwordHash: true },
    });

    let locked = 0;
    const membersOnIt: string[] = [];
    for (const a of accounts) {
      if (!(await bcrypt.compare(known, a.passwordHash))) continue;
      if (a.role === "member") {
        membersOnIt.push(a.username);
        continue;
      }
      await prisma.$transaction([
        prisma.user.update({
          where: { id: a.id },
          data: {
            passwordHash: await bcrypt.hash(randomBytes(32).toString("hex"), 10),
            sessionsValidAfter: new Date(),
          },
        }),
        prisma.passkey.deleteMany({ where: { userId: a.id } }),
        prisma.auditLog.create({
          data: {
            action: "user.password_lock",
            targetType: "user",
            targetId: a.id,
            meta: {
              targetName: a.displayName,
              by: "deploy: lock-seed-passwords",
              reason: "still had the public development password",
            },
          },
        }),
      ]);
      locked++;
      console.log(`lock-seed-passwords: locked ${a.username} (${a.role}): new random password, open sessions closed.`);
    }

    console.log(
      locked
        ? `lock-seed-passwords: ${locked} staff account(s) locked.`
        : `lock-seed-passwords: no staff account has the development password (${accounts.length} checked).`,
    );
    if (membersOnIt.length)
      console.log(
        `lock-seed-passwords: note: ${membersOnIt.length} member account(s) from the seed still have it and were left alone: ${membersOnIt.join(", ")}.`,
      );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error("lock-seed-passwords: failed, continuing the build.", e);
});
