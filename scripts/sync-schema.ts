import { PrismaClient } from "@prisma/client";

// Additive schema changes for a database that already holds data.
//
// The production database was created with `prisma db push` and is never reset, so a
// new table in prisma/schema.prisma has to be created there by hand. This script does
// that at build time (see vercel.json), before `next build`.
//
// Every step only ADDS something and is written so that running it again changes
// nothing (IF NOT EXISTS). It never alters or drops what is already there. The SQL is
// what `prisma migrate diff --script` prints for the same change, so afterwards the
// database and the schema file agree and a later `prisma db push` finds nothing to do.
//
// To add a step: change prisma/schema.prisma, print the SQL with
//   pnpm prisma migrate diff --from-url "$DATABASE_URL" --to-schema-datamodel prisma/schema.prisma --script
// and append it below in its idempotent form.
//
// Unlike the content syncs, a failure here FAILS the build: the new code expects the
// table, and a failed build simply leaves the previous deployment serving the site.

const STEPS: { name: string; sql: string[] }[] = [
  {
    name: "Passkey table",
    sql: [
      `CREATE TABLE IF NOT EXISTS "Passkey" (
        "id" TEXT NOT NULL,
        "userId" TEXT NOT NULL,
        "publicKey" TEXT NOT NULL,
        "counter" BIGINT NOT NULL DEFAULT 0,
        "transports" JSONB NOT NULL DEFAULT '[]',
        "deviceType" TEXT NOT NULL,
        "backedUp" BOOLEAN NOT NULL DEFAULT false,
        "name" TEXT NOT NULL,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "lastUsedAt" TIMESTAMP(3),
        CONSTRAINT "Passkey_pkey" PRIMARY KEY ("id")
      )`,
      `CREATE INDEX IF NOT EXISTS "Passkey_userId_idx" ON "Passkey"("userId")`,
      `DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Passkey_userId_fkey') THEN
          ALTER TABLE "Passkey" ADD CONSTRAINT "Passkey_userId_fkey"
            FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
        END IF;
      END $$`,
    ],
  },
  {
    name: "User.sessionsValidAfter column",
    sql: [`ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "sessionsValidAfter" TIMESTAMP(3)`],
  },
];

async function main() {
  if (!process.env.DATABASE_URL) {
    console.log("sync-schema: no DATABASE_URL, skipping.");
    return;
  }
  if (process.env.VERCEL && process.env.VERCEL_ENV !== "production") {
    console.log("sync-schema: not a production deployment, skipping.");
    return;
  }

  const prisma = new PrismaClient();
  try {
    for (const step of STEPS) {
      for (const sql of step.sql) await prisma.$executeRawUnsafe(sql);
      console.log(`sync-schema: ${step.name} is in place.`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error("sync-schema: failed, stopping the build.", e);
  process.exit(1);
});
