import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/guards";
import { canAny } from "@/lib/rbac";
import { PRIVILEGES, ROLE_LABELS } from "@/lib/constants";
import { PageHeader, SectionHeader, Avatar } from "@/components/ui";
import { ProfileForm } from "./_components/ProfileForm";
import { PasskeyManager } from "./_components/PasskeyManager";
import { PasswordForm } from "./_components/PasswordForm";
import { PASSWORD_MIN } from "@/lib/passwords";
import { MAX_PASSKEYS } from "@/lib/passkeys";
import { num } from "@/lib/format";

export const dynamic = "force-dynamic";

// "Dec 16, 2026", worked out on the server so it cannot differ between server and browser.
const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export const metadata: Metadata = {
  title: "Edit Profile — My Desk",
  description: "Update your display name, byline title, bio, password and passkeys on BTCSCAM.COM.",
};

export default async function ProfilePage() {
  const user = await requireUser("/desk/profile");
  const isStaff = canAny(user, [PRIVILEGES.STAFF_ACCESS, PRIVILEGES.ADMIN_ACCESS]);

  // SessionUser has no bio — pull it fresh for the form default.
  const record = await prisma.user.findUnique({
    where: { id: user.id },
    select: { bio: true },
  });
  const passkeys = await prisma.passkey.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, createdAt: true, lastUsedAt: true, backedUp: true },
  });

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        crumbs={[{ label: "My Desk", href: "/desk" }, { label: "Edit profile" }]}
        title="Edit profile"
        lede="Control how you appear across the Watch: on bylines, forum threads and reports."
      />

      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
        <div className="flex flex-col gap-6">
          <section className="border border-rule bg-card p-6 sm:p-7">
            <SectionHeader title="Profile" />
            <ProfileForm
              displayName={user.displayName}
              bio={record?.bio ?? ""}
              title={user.title ?? ""}
              isStaff={isStaff}
            />
          </section>
          <PasswordForm minLength={PASSWORD_MIN} />
          <PasskeyManager
            limit={MAX_PASSKEYS}
            passkeys={passkeys.map((k) => ({
              id: k.id,
              name: k.name,
              added: shortDate.format(k.createdAt),
              lastUsed: k.lastUsedAt ? shortDate.format(k.lastUsedAt) : null,
              synced: k.backedUp,
            }))}
          />
        </div>

        <aside className="border border-rule bg-card p-6">
          <div className="flex items-center gap-3.5">
            <Avatar name={user.displayName} size={48} />
            <div className="min-w-0">
              <div className="font-display text-[20px] leading-[1.2] text-ink truncate">
                {user.displayName}
              </div>
              <div className="mt-0.5 text-[14px] text-meta truncate">@{user.username}</div>
            </div>
          </div>
          <dl className="mt-5 border-t border-rule">
            <div className="flex items-baseline justify-between gap-4 border-b border-rule py-3">
              <dt className="text-[14px] text-meta">Role</dt>
              <dd className="text-[15px] font-medium text-ink text-right">{ROLE_LABELS[user.role]}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-b border-rule py-3">
              <dt className="text-[14px] text-meta">Email</dt>
              <dd className="min-w-0 text-[15px] font-medium text-ink text-right break-all">{user.email}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-b border-rule py-3">
              <dt className="text-[14px] text-meta">Trust score</dt>
              <dd className="font-display text-[24px] leading-none text-ink">{num(user.reputation)}</dd>
            </div>
          </dl>
          <p className="mt-4 text-[13px] leading-[1.5] text-meta">
            Role, email and trust score are managed by the newsroom and cannot be changed here.
          </p>
        </aside>
      </div>
    </div>
  );
}
