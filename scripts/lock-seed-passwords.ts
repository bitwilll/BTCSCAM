import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { seedPassword } from "./seed-password";

// Locks accounts that still have the development password.
//
// `pnpm db:seed` creates the newsroom accounts (editors, the manager, copywriters,
// contributors) and two sample members with one shared password, and prisma/seed.ts is
// public. On a live site that makes those accounts open to anyone who reads the
// repository.
//
// It looks at every account with a staff role and at every account the seed made
// (those have an @btcscam.com address). For each one still on that password, it:
//   • replaces the password with a random one that nobody knows,
//   • closes every session already open on the account (see sessionsValidAfter in
//     src/lib/auth.ts), so someone who had already logged in is thrown out, and
//   • removes any passkeys on it, which could only have been added with that login.
// The account itself, its role, its bylines and its articles are left as they are.
//
// There is no password reset on the site yet, so a locked account stays locked until
// someone with database access gives it a new password. A member who signed up
// themselves is never looked at, whatever password they chose.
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
    // Every staff account, plus the seed's own accounts (they all have an @btcscam.com
    // address). That keeps the check to a handful of rows however many members have
    // signed up.
    const accounts = await prisma.user.findMany({
      where: { OR: [{ role: { not: "member" } }, { email: { endsWith: "@btcscam.com" } }] },
      select: { id: true, username: true, role: true, displayName: true, passwordHash: true },
    });

    let locked = 0;
    for (const a of accounts) {
      if (!(await bcrypt.compare(known, a.passwordHash))) continue;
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
        ? `lock-seed-passwords: ${locked} account(s) locked.`
        : `lock-seed-passwords: no staff or seed account has the development password (${accounts.length} checked).`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error("lock-seed-passwords: failed, continuing the build.", e);
});
