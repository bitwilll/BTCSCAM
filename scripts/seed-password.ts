import { readFileSync } from "node:fs";
import { join } from "node:path";

// prisma/seed.ts gives every account it creates one shared development password, and
// that file is public. These helpers let the build-time scripts recognise an account
// that is still on it, without the password being written down a second time.

/** The shared development password, read from prisma/seed.ts. Null if it cannot be found. */
export function seedPassword(): string | null {
  try {
    const seed = readFileSync(join(process.cwd(), "prisma", "seed.ts"), "utf8");
    return seed.match(/const DEV_PASSWORD = "([^"]+)"/)?.[1] ?? null;
  } catch {
    return null;
  }
}
