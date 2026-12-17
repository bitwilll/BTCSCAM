"use client";

import { useActionState } from "react";
import { createThread, type ThreadFormState } from "@/actions/forum";
import { Button } from "@/components/ui";

const LABEL = "block text-[14px] font-medium text-ink mb-1.5";
const FIELD =
  "w-full px-3.5 border border-line-strong bg-card text-[16px] text-ink placeholder:text-faint outline-none focus:border-ink";

export function NewThreadForm({
  categories,
  defaultCategoryId,
}: {
  categories: { id: string; name: string }[];
  defaultCategoryId?: string;
}) {
  const [state, action, pending] = useActionState<ThreadFormState, FormData>(createThread, null);

  return (
    <form action={action} className="flex flex-col gap-5">
      <div>
        <label htmlFor="thread-title" className={LABEL}>
          Title
        </label>
        <input
          id="thread-title"
          name="title"
          type="text"
          required
          minLength={5}
          maxLength={160}
          placeholder="Specific beats loud"
          className={`${FIELD} h-12`}
        />
      </div>

      <div>
        <label htmlFor="thread-category" className={LABEL}>
          Category
        </label>
        <select
          id="thread-category"
          name="categoryId"
          required
          defaultValue={defaultCategoryId ?? ""}
          className={`${FIELD} h-12`}
        >
          <option value="" disabled>
            Choose a category…
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="thread-body" className={LABEL}>
          What happened
        </label>
        <textarea
          id="thread-body"
          name="body"
          required
          minLength={10}
          rows={8}
          placeholder="What happened, when, links and evidence."
          className={`${FIELD} py-3 leading-[1.55] resize-y`}
        />
        <p className="mt-1.5 text-[13px] text-meta">
          The forum verifies. Give it something to verify.
        </p>
      </div>

      {state?.error && (
        <p role="alert" className="text-[14px] text-danger">
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" variant="primary" size="lg" disabled={pending}>
          {pending ? "Posting…" : "Post thread"}
        </Button>
        <span className="text-[13px] text-meta">Not financial advice · Verify everything</span>
      </div>
    </form>
  );
}
