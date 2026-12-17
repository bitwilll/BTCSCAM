import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ButtonLink, Kicker, PageHeader } from "@/components/ui";
import { byline } from "@/lib/format";
import { StatusTag } from "../_components/StatusTag";
import { Prose } from "../_components/Prose";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const op = await prisma.stingOperation.findUnique({ where: { slug } });
  if (!op) return { title: "Operation not found" };
  return {
    title: `${op.title} — Sting Operations`,
    description: op.summary,
  };
}

export default async function StingOperationDetail({ params }: Params) {
  const { slug } = await params;
  const op = await prisma.stingOperation.findUnique({ where: { slug } });
  if (!op) notFound();

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        crumbs={[{ label: "Sting operations", href: "/sting-operations" }, { label: op.title }]}
        title={op.title}
        lede={op.summary}
      >
        <div className="flex flex-wrap items-center gap-3">
          <StatusTag status={op.status} />
          <span className="text-[13px] text-meta">Filed {byline(op.createdAt)}</span>
        </div>
      </PageHeader>

      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          {op.body ? (
            <Prose body={op.body} />
          ) : (
            <p className="max-w-[64ch] text-[16px] leading-[1.6] text-body-2">
              The full write-up for this operation has not been released yet. Check back once the
              evidence has been cleared for publication.
            </p>
          )}
        </div>

        <aside className="flex flex-col gap-6">
          <div className="border border-rule bg-card p-6">
            <Kicker color="accent">Spotted this operator?</Kicker>
            <p className="mt-2 text-[15px] leading-[1.6] text-body-2">
              If you have first-hand evidence (screenshots, wallet addresses or scripts), send it
              to our investigators. Verified reports feed straight into the Scam Database.
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <ButtonLink href="/report" variant="primary" size="md" full>
                Report a scam
              </ButtonLink>
              <ButtonLink href="/consultation" variant="ghost" size="md" full>
                Contact the team
              </ButtonLink>
            </div>
          </div>
          <p className="text-[13px] leading-[1.55] text-meta">
            Watch, don&apos;t touch. No real funds ever enter an op.
          </p>
          <Link
            href="/sting-operations"
            className="text-[14px] font-semibold text-accent hover:underline underline-offset-4"
          >
            ← All operations
          </Link>
        </aside>
      </div>
    </div>
  );
}
