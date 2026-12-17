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
  {
    name: "Chat storage (ChatConversation, ChatMessage)",
    sql: [
      `CREATE TABLE IF NOT EXISTS "ChatConversation" (
        "id" TEXT NOT NULL,
        "tokenHash" TEXT,
        "userId" TEXT,
        "status" TEXT NOT NULL DEFAULT 'open',
        "awaitingReply" BOOLEAN NOT NULL DEFAULT true,
        "endedByVisitor" BOOLEAN NOT NULL DEFAULT false,
        "startedOnPath" TEXT,
        "ipHash" TEXT,
        "visitorSeenAt" TIMESTAMP(3),
        "lastMessageAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "ChatConversation_pkey" PRIMARY KEY ("id")
      )`,
      `CREATE TABLE IF NOT EXISTS "ChatMessage" (
        "id" TEXT NOT NULL,
        "conversationId" TEXT NOT NULL,
        "fromStaff" BOOLEAN NOT NULL DEFAULT false,
        "authorId" TEXT,
        "body" TEXT NOT NULL,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "ChatMessage_pkey" PRIMARY KEY ("id")
      )`,
      `CREATE UNIQUE INDEX IF NOT EXISTS "ChatConversation_tokenHash_key" ON "ChatConversation"("tokenHash")`,
      `CREATE INDEX IF NOT EXISTS "ChatConversation_status_lastMessageAt_idx" ON "ChatConversation"("status", "lastMessageAt")`,
      `CREATE INDEX IF NOT EXISTS "ChatConversation_userId_idx" ON "ChatConversation"("userId")`,
      `CREATE INDEX IF NOT EXISTS "ChatConversation_ipHash_createdAt_idx" ON "ChatConversation"("ipHash", "createdAt")`,
      `CREATE INDEX IF NOT EXISTS "ChatMessage_conversationId_createdAt_idx" ON "ChatMessage"("conversationId", "createdAt")`,
      `DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ChatConversation_userId_fkey') THEN
          ALTER TABLE "ChatConversation" ADD CONSTRAINT "ChatConversation_userId_fkey"
            FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
        END IF;
      END $$`,
      `DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ChatMessage_conversationId_fkey') THEN
          ALTER TABLE "ChatMessage" ADD CONSTRAINT "ChatMessage_conversationId_fkey"
            FOREIGN KEY ("conversationId") REFERENCES "ChatConversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
        END IF;
      END $$`,
      `DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ChatMessage_authorId_fkey') THEN
          ALTER TABLE "ChatMessage" ADD CONSTRAINT "ChatMessage_authorId_fkey"
            FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
        END IF;
      END $$`,
    ],
  },
  {
    name: "Article.tldr column",
    sql: [`ALTER TABLE "Article" ADD COLUMN IF NOT EXISTS "tldr" TEXT`],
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
