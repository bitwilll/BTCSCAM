"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession, destroySession, hashPassword, safeNext, verifyPassword } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { passwordProblem, readResetToken, resetStillValid } from "@/lib/passwords";

export type AuthState = { error?: string } | null;

const registerSchema = z.object({
  email: z.string().email("Enter a valid email"),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(24)
    .regex(/^[a-zA-Z0-9_]+$/, "Letters, numbers and underscores only"),
  displayName: z.string().min(2, "Enter a display name").max(48),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse({
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    username: String(formData.get("username") ?? "").trim(),
    displayName: String(formData.get("displayName") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { email, username, displayName, password } = parsed.data;

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { username }] },
  });
  if (existing)
    return { error: existing.email === email ? "That email is already registered." : "That username is taken." };

  const user = await prisma.user.create({
    data: {
      email,
      username: slugify(username).replace(/-/g, "_") || username,
      displayName,
      passwordHash: await hashPassword(password),
      role: "member",
    },
  });
  await createSession(user.id);
  // A short welcome that offers a passkey; "Not now" there leads on to the desk.
  redirect("/desk/welcome");
}

const loginSchema = z.object({
  identifier: z.string().min(1, "Enter your email or username"),
  password: z.string().min(1, "Enter your password"),
});

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const next = String(formData.get("next") ?? "").trim();
  const parsed = loginSchema.safeParse({
    identifier: String(formData.get("identifier") ?? "").trim().toLowerCase(),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { identifier, password } = parsed.data;

  const user = await prisma.user.findFirst({
    where: { OR: [{ email: identifier }, { username: identifier }] },
  });
  if (!user || !(await verifyPassword(password, user.passwordHash)))
    return { error: "Invalid credentials." };
  if (user.isBanned) return { error: "This account has been suspended." };
  if (!user.isActive) return { error: "This account is inactive." };

  await createSession(user.id);
  redirect(safeNext(next));
}

/** Choose a new password using a reset link a staff member created. */
export async function resetPasswordAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const token = String(formData.get("token") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const claim = await readResetToken(token);
  const user = claim ? await prisma.user.findUnique({ where: { id: claim.userId } }) : null;
  if (!claim || !user || !resetStillValid(claim.stamp, user.passwordHash))
    return { error: "This reset link has expired or has already been used. Ask for a new one." };

  const problem = passwordProblem(next);
  if (problem) return { error: problem };
  if (next !== confirm) return { error: "The two passwords do not match." };

  await prisma.user.update({
    where: { id: user.id },
    // Anyone still logged in on this account from before is logged out.
    data: { passwordHash: await hashPassword(next), sessionsValidAfter: new Date() },
  });
  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      action: "user.password_reset",
      targetType: "user",
      targetId: user.id,
      meta: { via: "reset link" },
    },
  });
  redirect("/login?reset=1");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}
