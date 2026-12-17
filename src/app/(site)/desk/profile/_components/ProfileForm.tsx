"use client";

import { useActionState } from "react";
import { updateProfile, type ProfileState } from "@/actions/account";
import { Button } from "@/components/ui";

const LABEL = "mb-1.5 block text-[14px] font-medium text-ink";
const HELP = "mt-1.5 block text-[13px] text-meta";
const INPUT =
  "w-full h-12 px-3.5 border border-line-strong bg-card text-[16px] text-ink outline-none focus:border-ink";
const TEXTAREA =
  "w-full px-3.5 py-3 border border-line-strong bg-card text-[16px] leading-[1.6] text-ink outline-none focus:border-ink resize-y";

export function ProfileForm({
  displayName,
  bio,
  title,
  isStaff,
}: {
  displayName: string;
  bio: string;
  title: string;
  isStaff: boolean;
}) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(updateProfile, null);

  return (
    <form action={action} className="space-y-5">
      <label className="block">
        <span className={LABEL}>Display name</span>
        <input
          name="displayName"
          type="text"
          defaultValue={displayName}
          required
          minLength={2}
          maxLength={48}
          autoComplete="name"
          className={INPUT}
        />
        <span className={HELP}>
          Shown on your bylines, threads and reports. 2–48 characters.
        </span>
      </label>

      <label className="block">
        <span className={LABEL}>Byline title</span>
        <input
          name="title"
          type="text"
          defaultValue={title}
          maxLength={80}
          readOnly={!isStaff}
          aria-readonly={!isStaff}
          placeholder={isStaff ? "e.g. Chief Investigations Editor" : "Assigned by staff"}
          className={
            isStaff
              ? INPUT
              : "w-full h-12 px-3.5 border border-rule bg-surface-dim text-[16px] text-meta cursor-not-allowed outline-none"
          }
        />
        <span className={HELP}>
          {isStaff
            ? "Your masthead title. Appears next to your byline."
            : "Titles are assigned by the newsroom. Members cannot edit this."}
        </span>
      </label>

      <label className="block">
        <span className={LABEL}>Bio</span>
        <textarea
          name="bio"
          defaultValue={bio}
          rows={5}
          maxLength={500}
          placeholder="A short line about who you are and what you watch for."
          className={TEXTAREA}
        />
        <span className={HELP}>Up to 500 characters.</span>
      </label>

      {state?.error && (
        <p role="alert" className="text-[14px] leading-[1.5] text-danger">
          {state.error}
        </p>
      )}
      {state?.ok && state.message && (
        <p role="status" className="text-[14px] leading-[1.5] text-safe">
          {state.message}
        </p>
      )}

      <div className="flex items-center gap-3 pt-1">
        <Button type="submit" variant="primary" size="md" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
