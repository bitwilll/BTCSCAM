import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requirePrivilege } from "@/lib/guards";
import {
  can,
  canAssignRole as mayAssign,
  canManageRole,
  canResetPassword,
  effectivePrivileges,
} from "@/lib/rbac";
import { RESET_HOURS } from "@/lib/passwords";
import { ROLES, ROLE_LABELS, PRIVILEGES as PV, ALL_PRIVILEGES, type Role } from "@/lib/constants";
import { Avatar, Kicker, SectionHeader, Tag } from "@/components/ui";
import { byline, num, toStrArray } from "@/lib/format";
import { RoleForm } from "./_components/RoleForm";
import { PrivilegeGrid } from "./_components/PrivilegeGrid";
import { UserModActions } from "./_components/UserModActions";
import { ResetLink } from "./_components/ResetLink";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Manage User",
  description: "Assign roles, grant privileges and moderate an account.",
};

export default async function ManageUserPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requirePrivilege(PV.USER_MANAGE);
  const { id } = await params;

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) notFound();

  const isSelf = target.id === actor.id;
  const outranksActor = !canManageRole(actor.role, target.role);
  const manageable = !isSelf && !outranksActor;

  const assignableRoles: Role[] = ROLES.filter((r) => mayAssign(actor.role, r));

  const canAssignRole = can(actor, PV.USER_ASSIGN_ROLE) && manageable;
  const canGrantPriv = can(actor, PV.USER_GRANT_PRIVILEGE) && manageable;
  const canBan = can(actor, PV.USER_BAN) && manageable;
  const canActive = can(actor, PV.USER_MANAGE) && manageable;

  const extra = toStrArray(target.extraPrivileges);
  const revoked = toStrArray(target.revokedPrivileges);
  const effective = effectivePrivileges(target.role, target.extraPrivileges, target.revokedPrivileges);

  const roleDisabledReason = isSelf
    ? "You cannot change your own role."
    : outranksActor
      ? target.role === "superadmin"
        ? "This account is a super admin. Only another super admin can manage it."
        : "This user is ranked at or above you — only an administrator can manage them."
      : undefined;

  return (
    <div>
      {/* Breadcrumb */}
      <Link href="/admin/users" className="kicker text-meta hover:text-ink">
        ← Users &amp; Roles
      </Link>

      {/* Profile header */}
      <div className="border-b border-ink pb-6 mt-3 mb-8">
        <div className="flex items-start gap-4">
          <Avatar name={target.displayName} size={56} />
          <div className="min-w-0">
            <h1 className="font-display text-4xl sm:text-5xl text-ink leading-[0.9]">{target.displayName}</h1>
            <div className="mono text-[12px] text-meta mt-2">@{target.username} · {target.email}</div>
            {target.title && <div className="mono text-[11px] uppercase tracking-wide text-accent mt-1">{target.title}</div>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-4">
          <Kicker color={target.role === "admin" || target.role === "superadmin" ? "red" : "accent"}>{ROLE_LABELS[target.role as Role] ?? target.role}</Kicker>
          <span className="text-faint">·</span>
          {target.isBanned ? <Tag tone="red">Banned</Tag> : !target.isActive ? <Tag tone="outline">Inactive</Tag> : <Tag tone="green">Active</Tag>}
          {isSelf && <Tag tone="paper">You</Tag>}
        </div>
      </div>

      {/* Meta grid */}
      <div className="grid sm:grid-cols-3 gap-px bg-rule border border-rule mb-10">
        {[
          { label: "Reputation", value: num(target.reputation) },
          { label: "Effective Privileges", value: `${effective.length} / ${ALL_PRIVILEGES.length}` },
          { label: "Member Since", value: byline(target.createdAt) },
        ].map((m) => (
          <div key={m.label} className="bg-surface-dim p-4">
            <div className="eyebrow mb-1">{m.label}</div>
            <div className="mono font-black text-[24px] text-ink">{m.value}</div>
          </div>
        ))}
      </div>

      {target.bio && (
        <div className="mb-10">
          <SectionHeader title="Bio" />
          <p className="text-body-2 max-w-2xl">{target.bio}</p>
        </div>
      )}

      {/* Role assignment */}
      <div className="mb-10">
        <SectionHeader title="Role Assignment" />
        <div className="max-w-xl">
          <RoleForm
            targetId={target.id}
            currentRole={target.role as Role}
            assignableRoles={assignableRoles}
            disabled={!canAssignRole}
            disabledReason={
              !can(actor, PV.USER_ASSIGN_ROLE)
                ? "You do not have permission to assign roles."
                : roleDisabledReason
            }
          />
        </div>
      </div>

      {/* Effective privileges + overrides */}
      <div className="mb-10">
        <SectionHeader title="Privileges" />
        <p className="mono text-[11px] text-meta mb-4 max-w-2xl">
          Effective set = role defaults ∪ explicit grants − explicit revocations. Overrides here apply on top of
          the {ROLE_LABELS[target.role as Role] ?? target.role} role.
        </p>
        <PrivilegeGrid
          targetId={target.id}
          role={target.role as Role}
          extraPrivileges={extra}
          revokedPrivileges={revoked}
          canGrant={canGrantPriv}
        />
      </div>

      {/* Moderation */}
      <div className="mb-6">
        <SectionHeader title="Moderation" />
        <div className="max-w-xl">
          {isSelf ? (
            <p className="mono text-[11px] text-danger">You cannot moderate your own account.</p>
          ) : (
            <UserModActions
              targetId={target.id}
              isBanned={target.isBanned}
              isActive={target.isActive}
              canBan={canBan}
              canManage={canActive}
            />
          )}
          <div className="mt-4">
            <ResetLink
              targetId={target.id}
              hours={RESET_HOURS}
              disabledReason={
                isSelf
                  ? "Change your own password under Edit profile."
                  : !canResetPassword(actor.role, target.role)
                    ? "Only a super admin can reset the password of an account at or above your own rank."
                    : undefined
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}
