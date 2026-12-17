// The archive: every story that has been published, including the ones staff have since
// moved to "archived", and every alert ever issued, grouped by calendar month (UTC).

import { prisma } from "@/lib/db";

/** Statuses a reader may open. Drafts and stories in review are never listed. */
export const PUBLIC_STATUSES = ["published", "archived"];

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export type ArchiveMonth = { year: number; month: number; stories: number; alerts: number };

export const monthHref = (year: number, month: number) =>
  `/archive/${year}/${String(month).padStart(2, "0")}`;

export const monthLabel = (year: number, month: number) => `${MONTH_NAMES[month - 1]} ${year}`;

/** First instant of the month and of the month after it, in UTC. */
export function monthRange(year: number, month: number): { gte: Date; lt: Date } {
  return { gte: new Date(Date.UTC(year, month - 1, 1)), lt: new Date(Date.UTC(year, month, 1)) };
}

/** Every month that has at least one story or alert, newest first. */
export async function getArchiveMonths(): Promise<ArchiveMonth[]> {
  // Dates only, grouped here rather than in SQL so it runs on any database Prisma supports.
  const [stories, alerts] = await Promise.all([
    prisma.article.findMany({
      where: { status: { in: PUBLIC_STATUSES }, publishedAt: { not: null } },
      select: { publishedAt: true },
    }),
    prisma.alert.findMany({ select: { createdAt: true } }),
  ]);

  const months = new Map<string, ArchiveMonth>();
  const bump = (d: Date, field: "stories" | "alerts") => {
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth() + 1;
    const key = `${year}-${month}`;
    const row = months.get(key) ?? { year, month, stories: 0, alerts: 0 };
    row[field] += 1;
    months.set(key, row);
  };
  for (const s of stories) if (s.publishedAt) bump(s.publishedAt, "stories");
  for (const a of alerts) bump(a.createdAt, "alerts");

  return [...months.values()].sort((a, b) => b.year - a.year || b.month - a.month);
}
