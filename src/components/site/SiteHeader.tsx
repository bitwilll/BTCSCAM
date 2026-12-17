"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/actions/auth";
import { PRIMARY_NAV, type NavGroup } from "@/lib/nav";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./Wordmark";

// The site header: one sticky row. Wordmark, the five menus, then the account tools and
// the one call to action. The row sits inside the 1200px page width, so there are only
// about 1136px to share: the menus, the tools and the gaps are sized to fit that with a
// little to spare, and nothing in the row may shrink or wrap. Below 1240px, where they
// no longer fit, the menus fold into a sheet behind the menu button.

type NavUser = { displayName: string; isStaff: boolean } | null;

const hrefMatches = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

// Pages that have their own place in the bar (About, Store) light up there only, not also
// on the menu that lists them.
const TOP_HREFS = new Set(PRIMARY_NAV.filter((g) => g.href).map((g) => g.href!));

const groupActive = (pathname: string, g: NavGroup) =>
  g.href
    ? hrefMatches(pathname, g.href)
    : (g.children ?? []).some((c) => !TOP_HREFS.has(c.href) && hrefMatches(pathname, c.href));

const ICON = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const TOP_LINK =
  "inline-flex h-10 items-center gap-1 px-2.5 text-[15px] font-medium whitespace-nowrap cursor-pointer bg-transparent border-0 hover:text-ink hover:no-underline";

const MENU_PANEL =
  "absolute top-full z-50 pt-2 fade-up-fast";
const MENU_CARD = "bg-card border border-rule shadow-overlay p-2";
const MENU_ITEM =
  "block w-full text-left px-3 py-2.5 hover:bg-surface-dim hover:no-underline cursor-pointer bg-transparent border-0";

export function SiteHeader({ user, cartCount = 0 }: { user: NavUser; cartCount?: number }) {
  const [open, setOpen] = useState("");
  const [sheet, setSheet] = useState(false);
  const pathname = usePathname();
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open && !sheet) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen("");
        setSheet(false);
      }
    };
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen("");
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open, sheet]);

  return (
    <header ref={rootRef} className="site-header sticky top-0 z-40 border-b border-rule">
      <div className="page flex h-16 items-center gap-3 min-[1240px]:gap-4">
        <Wordmark size="md" />

        {/* ── menus (desktop) ── */}
        <nav aria-label="Primary" className="hidden min-[1240px]:flex flex-none items-center ml-2">
          {PRIMARY_NAV.map((g) => {
            const active = groupActive(pathname, g);
            const isOpen = open === g.label;
            const tone = active ? "text-ink" : "text-body-2";
            if (g.href) {
              return (
                <Link key={g.label} href={g.href} className={`${TOP_LINK} ${tone}`}>
                  <span className={active ? "border-b-2 border-brand pb-0.5" : "pb-0.5 border-b-2 border-transparent"}>
                    {g.label}
                  </span>
                </Link>
              );
            }
            return (
              <div
                key={g.label}
                className="relative"
                onMouseEnter={() => setOpen(g.label)}
                onMouseLeave={() => setOpen("")}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-haspopup="true"
                  onClick={() => setOpen(isOpen ? "" : g.label)}
                  className={`${TOP_LINK} ${isOpen ? "text-ink" : tone}`}
                >
                  <span className={active ? "border-b-2 border-brand pb-0.5" : "pb-0.5 border-b-2 border-transparent"}>
                    {g.label}
                  </span>
                  <svg {...ICON} width={14} height={14} className={`text-faint transition-transform ${isOpen ? "rotate-180" : ""}`}>
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
                {isOpen && (
                  <div className={`${MENU_PANEL} left-0 w-[320px]`}>
                    <div className={MENU_CARD}>
                      {g.children!.map((c) => (
                        <Link key={c.href} href={c.href} className={MENU_ITEM} onClick={() => setOpen("")}>
                          <span
                            className={`block text-[15px] font-semibold ${
                              hrefMatches(pathname, c.href) ? "text-accent" : "text-ink"
                            }`}
                          >
                            {c.label}
                          </span>
                          {c.note && <span className="mt-0.5 block text-[13px] leading-snug text-meta">{c.note}</span>}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="flex-1" />

        {/* ── tools ── */}
        <div className="flex flex-none items-center gap-0.5 sm:gap-1">
          <ThemeToggle className="max-[419px]:hidden" />
          <Link
            href="/cart"
            aria-label={cartCount > 0 ? `Cart, ${cartCount} items` : "Cart"}
            className="relative inline-grid h-11 w-10 place-items-center text-body-2 hover:text-ink"
          >
            <svg {...ICON}>
              <path d="M6 7h12l-1 12H7L6 7Z" />
              <path d="M9 7V6a3 3 0 0 1 6 0v1" />
            </svg>
            {cartCount > 0 && (
              <span className="absolute right-0 top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-ink px-1 text-[11px] font-bold leading-none text-paper">
                {cartCount}
              </span>
            )}
          </Link>

          {user ? (
            <div
              className="relative hidden sm:block"
              onMouseEnter={() => setOpen("account")}
              onMouseLeave={() => setOpen("")}
            >
              <button
                type="button"
                aria-expanded={open === "account"}
                aria-haspopup="true"
                aria-label="Your account"
                onClick={() => setOpen(open === "account" ? "" : "account")}
                className="inline-flex h-11 items-center gap-2 px-2 bg-transparent border-0 cursor-pointer text-[15px] font-medium text-body-2 hover:text-ink"
              >
                <span className="grid h-7 w-7 place-items-center rounded-full bg-surface-alt text-[12px] font-bold text-ink">
                  {user.displayName.trim().charAt(0).toUpperCase() || "?"}
                </span>
              </button>
              {open === "account" && (
                <div className={`${MENU_PANEL} right-0 w-[230px]`}>
                  <div className={MENU_CARD}>
                    <Link href="/desk" onClick={() => setOpen("")} className={`${MENU_ITEM} text-[15px] font-medium text-ink`}>
                      My Desk
                    </Link>
                    <Link href="/desk/profile" onClick={() => setOpen("")} className={`${MENU_ITEM} text-[15px] font-medium text-ink`}>
                      Profile &amp; passkeys
                    </Link>
                    <Link href="/orders" onClick={() => setOpen("")} className={`${MENU_ITEM} text-[15px] font-medium text-ink`}>
                      Orders
                    </Link>
                    {user.isStaff && (
                      <Link href="/staff" onClick={() => setOpen("")} className={`${MENU_ITEM} text-[15px] font-medium text-ink`}>
                        Staff console
                      </Link>
                    )}
                    <form action={logoutAction} className="mt-1 border-t border-rule pt-1">
                      <button type="submit" className={`${MENU_ITEM} text-[15px] font-medium text-body-2`}>
                        Log out
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="hidden sm:inline-flex h-11 items-center px-2.5 text-[15px] font-medium whitespace-nowrap text-body-2 hover:text-ink hover:no-underline"
            >
              Log in
            </Link>
          )}

          <Link
            href="/report"
            className="ml-1 inline-flex h-10 items-center px-3.5 sm:px-4 text-[14px] font-semibold whitespace-nowrap bg-brand text-ink hover:brightness-95 hover:no-underline"
          >
            Report<span className="max-sm:hidden">&nbsp;a scam</span>
          </Link>

          <button
            type="button"
            className="min-[1240px]:hidden inline-grid h-11 w-10 place-items-center bg-transparent border-0 cursor-pointer text-ink"
            aria-expanded={sheet}
            aria-controls="site-menu"
            aria-label={sheet ? "Close menu" : "Open menu"}
            onClick={() => setSheet((v) => !v)}
          >
            <svg {...ICON} width={22} height={22}>
              {sheet ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {/* ── menu sheet (phone and tablet) ── */}
      {sheet && (
        <div
          id="site-menu"
          className="min-[1240px]:hidden border-t border-rule bg-paper max-h-[calc(100dvh-64px)] overflow-y-auto fade-up-fast"
          // Following any link in the sheet closes it.
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) setSheet(false);
          }}
        >
          <div className="page py-4 grid gap-x-8 gap-y-5 sm:grid-cols-2 md:grid-cols-3">
            {PRIMARY_NAV.filter((g) => g.children).map((g) => (
              <div key={g.label}>
                <div className="kicker text-meta">{g.label}</div>
                <div className="mt-1">
                  {g.children!.map((c) => (
                    <Link
                      key={c.href}
                      href={c.href}
                      className={`block py-2.5 text-[17px] font-medium hover:no-underline ${
                        hrefMatches(pathname, c.href) ? "text-accent" : "text-ink"
                      }`}
                    >
                      {c.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
            <div>
              <div className="kicker text-meta">Account</div>
              <div className="mt-1">
                {PRIMARY_NAV.filter((g) => g.href && g.href !== "/store").map((g) => (
                  <Link key={g.label} href={g.href!} className="block py-2.5 text-[17px] font-medium text-ink">
                    {g.label}
                  </Link>
                ))}
                <Link href="/subscribe" className="block py-2.5 text-[17px] font-medium text-ink">
                  Subscribe
                </Link>
                <Link href={user ? "/desk" : "/login"} className="block py-2.5 text-[17px] font-medium text-ink">
                  {user ? "My Desk" : "Log in"}
                </Link>
                {user?.isStaff && (
                  <Link href="/staff" className="block py-2.5 text-[17px] font-medium text-ink">
                    Staff console
                  </Link>
                )}
                <div className="min-[420px]:hidden flex items-center justify-between py-1 text-[17px] font-medium text-ink">
                  Light / dark
                  <ThemeToggle />
                </div>
                {user && (
                  <form action={logoutAction}>
                    <button
                      type="submit"
                      className="block py-2.5 text-[17px] font-medium text-body-2 bg-transparent border-0 cursor-pointer"
                    >
                      Log out
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
