import { Tag } from "@/components/ui";

const TONE: Record<string, "black" | "warn" | "neutral"> = {
  active: "black",
  planning: "warn",
  closed: "neutral",
};

const LABEL: Record<string, string> = {
  active: "Active",
  planning: "Planning",
  closed: "Closed",
};

/** Operation stage, as the site's standard small tag. */
export function StatusTag({ status }: { status: string }) {
  return <Tag tone={TONE[status] ?? "paper"}>{LABEL[status] ?? status}</Tag>;
}
