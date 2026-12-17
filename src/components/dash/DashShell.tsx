"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logoutAction } from "@/actions/auth";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { Wordmark } from "@/components/site/Wordmark";
import { Button } from "@/components/ui";

export type DashNavItem = { label: string; href: string; group?: string };

export function DashShell({
  items,
  user,
  children,
}: {
  items: DashNavItem[];
  user: { displayName: string; role: string };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) =>
    pathname === href || (href !== "/staff" && href !== "/admin" && pathname.startsWith(href));

  const groups = [...new Set(items.map((i) => i.group ?? ""))];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-paper">
      {/* sidebar: the staff console menu */}
      <aside
        className={`border-b border-rule bg-surface-dim lg:w-64 lg:shrink-0 lg:min-h-screen lg:border-b-0 lg:border-r ${
          open ? "block" : "hidden lg:block"
        }`}
      >
        <div className="border-b border-rule px-5 pt-5 pb-4">
          <Wordmark size="sm" />
          <div className="kicker mt-3 text-accent">Staff console</div>
          <div className="mt-1 text-[13px] text-meta">Signed in as {user.displayName}</div>
        </div>
        <nav className="py-4" aria-label="Staff console">
          {groups.map((g) => (
            <div key={g} className="mb-5 last:mb-0">
              {g && <div className="kicker mb-1.5 px-5 text-meta">{g}</div>}
              {items
                .filter((i) => (i.group ?? "") === g)
                .map((i) => (
                  <Link
                    key={i.href}
                    href={i.href}
                    onClick={() => setOpen(false)}
                    aria-current={isActive(i.href) ? "page" : undefined}
                    className={`block border-l-2 py-2 pl-[18px] pr-5 text-[15px] hover:no-underline ${
                      isActive(i.href)
                        ? "border-brand bg-card font-semibold text-ink"
                        : "border-transparent font-medium text-body-2 hover:bg-surface-alt hover:text-ink"
                    }`}
                  >
                    {i.label}
                  </Link>
                ))}
            </div>
          ))}
        </nav>
      </aside>

      {/* main */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-rule bg-paper px-5 py-2.5 sm:px-8">
          <button
            type="button"
            aria-expanded={open}
            className="lg:hidden inline-flex h-10 cursor-pointer items-center gap-2 border-0 bg-transparent text-[15px] font-medium text-ink"
            onClick={() => setOpen((v) => !v)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
            Menu
          </button>
          <div className="hidden lg:block kicker text-meta">Staff console</div>
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="text-right">
              <div className="text-[15px] font-semibold leading-tight text-ink">{user.displayName}</div>
              <div className="text-[13px] text-meta">{user.role}</div>
            </div>
            <ThemeToggle className="-mx-2" />
            <Link href="/" className="text-[14px] font-semibold text-accent hover:underline underline-offset-4">
              View site
            </Link>
            <form action={logoutAction}>
              <Button type="submit" variant="ghost" size="sm">
                Log out
              </Button>
            </form>
          </div>
        </header>
        <main className="flex-1 p-5 sm:p-8 max-w-[1200px] w-full fade-up">{children}</main>
      </div>
    </div>
  );
}
