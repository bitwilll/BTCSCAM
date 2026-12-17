import "server-only";
import { cookies, headers } from "next/headers";
import { createHmac } from "node:crypto";
import { cache } from "react";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { prisma } from "./db";
import { effectivePrivileges, type SessionUser } from "./rbac";
import type { Role, Privilege } from "./constants";

const COOKIE = "btcscam_session";
const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET || "dev-insecure-secret-change-me",
);

export async function hashPassword(pw: string): Promise<string> {
  return bcrypt.hash(pw, 10);
}
export async function verifyPassword(pw: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pw, hash);
}

export async function signSession(userId: string): Promise<string> {
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret);
}

async function readToken(token: string): Promise<{ userId: string; issuedAt: number } | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    if (payload.aud !== undefined) return null; // a scoped token is not a session
    if (typeof payload.sub !== "string") return null;
    // Milliseconds. A token with no issue time counts as the oldest possible.
    return { userId: payload.sub, issuedAt: typeof payload.iat === "number" ? payload.iat * 1000 : 0 };
  } catch {
    return null;
  }
}

/**
 * A short-lived signed value for something other than a session (the passkey challenge).
 * It carries an audience and never a `sub`, so it cannot be mistaken for a session
 * token, and a session token cannot be passed off as one of these.
 */
export async function signScoped(
  audience: string,
  payload: Record<string, string>,
  ttlSeconds: number,
): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + ttlSeconds)
    .sign(secret);
}

export async function readScoped(
  audience: string,
  token: string,
): Promise<Record<string, unknown> | null> {
  try {
    const { payload } = await jwtVerify(token, secret, { audience });
    return payload;
  } catch {
    return null;
  }
}

/** A keyed fingerprint of a value: stable, and meaningless without the server's secret. */
export function fingerprint(value: string): string {
  return createHmac("sha256", secret).update(value).digest("hex").slice(0, 32);
}

/**
 * The moment to store in User.sessionsValidAfter to close every session opened before
 * now while keeping one opened straight afterwards (session tokens are stamped to the
 * second, so the cut-off sits just before the current second).
 */
export function closeEarlierSessions(): Date {
  return new Date(Math.floor(Date.now() / 1000) * 1000 - 1);
}

/** Where to send someone after signing in: a path on this site, or their desk. */
export function safeNext(next: string | null | undefined): string {
  const n = (next ?? "").trim();
  if (!n.startsWith("/")) return "/desk";
  // Let the URL parser decide, the way a browser would: "//host", "/\\host" and the
  // same with a tab or newline tucked in all resolve to another site and are refused.
  try {
    const base = "http://same-site.invalid";
    const url = new URL(n, base);
    return url.origin === base ? url.pathname + url.search + url.hash : "/desk";
  } catch {
    return "/desk";
  }
}

export async function createSession(userId: string): Promise<void> {
  const token = await signSession(userId);
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

function bearerToken(header: string | null): string | undefined {
  const m = /^Bearer\s+(\S+)$/i.exec(header ?? "");
  return m?.[1];
}

/** Load the current user fresh from the DB (so role/privilege/ban changes apply immediately). */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  // The Android admin app has no cookie jar: it sends the same session token in an
  // Authorization header (see src/app/api/mobile). A browser never adds that header to
  // a request by itself, so it opens no cross-site hole.
  const token = jar.get(COOKIE)?.value ?? bearerToken((await headers()).get("authorization"));
  if (!token) return null;
  const session = await readToken(token);
  if (!session) return null;

  const u = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!u || !u.isActive) return null;
  // Every session on this account opened up to a given moment has been closed on
  // purpose (an account that was locked, for instance). The token itself is still
  // validly signed, so this is the only thing that turns it away.
  if (u.sessionsValidAfter && session.issuedAt <= u.sessionsValidAfter.getTime()) return null;

  return {
    id: u.id,
    email: u.email,
    username: u.username,
    displayName: u.displayName,
    role: u.role as Role,
    title: u.title,
    avatarLabel: u.avatarLabel,
    reputation: u.reputation,
    isActive: u.isActive,
    isBanned: u.isBanned,
    privileges: effectivePrivileges(u.role, u.extraPrivileges, u.revokedPrivileges),
  };
});

export type { SessionUser, Privilege };
