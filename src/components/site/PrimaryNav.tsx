"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/actions/auth";
import { ThemeToggle } from "./ThemeToggle";

// v4 nav structure
const NAV: { label: string; href?: string; items?: [string, string][] }[] = [
  { label: "SCAM DATABASE", href: "/database" },
  { label: "ALERTS", href: "/alerts" },
  {
    label: "COMMUNITY",
    items: [
      ["Forum", "/forum"],
      ["Sting Operations", "/sting-operations"],
      ["Gatherings", "/gatherings"],
      ["Scam Art", "/scam-art"],
    ],
  },
  {
    label: "MEDIA",
    items: [
      ["ScamCast", "/scamcast"],
      ["Magazine", "/magazine"],
      ["Film Fund", "/film-fundraiser"],
      ["Latest News", "/news"],
    ],
  },
  {
    label: "SERVICES",
    items: [
      ["Wallet Test", "/wallet-test"],
      ["Official Wallet Sites", "/official-wallet-sites"],
      ["Consultation", "/consultation"],
      ["Donate", "/donate"],
      ["For Satoshi", "/for-satoshi"],
    ],
  },
  { label: "STORE", href: "/store" },
];

type NavUser = { displayName: string; isStaff: boolean } | null;

const MENU_ITEM =
  "block w-full text-left px-5 py-[13px] font-sans text-[18px] text-ink border-b border-rule hover:bg-surface-alt hover:no-underline";

export function PrimaryNav({ user, cartCount = 0 }: { user: NavUser; cartCount?: number }) {
  const [open, setOpen] = useState<string>("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  const isActive = (g: (typeof NAV)[number]) =>
    g.href
      ? pathname === g.href || (g.href !== "/" && pathname.startsWith(g.href))
      : (g.items ?? []).some(([, h]) => pathname.startsWith(h.split("#")[0]));

  return (
    <nav className="sticky top-0 z-40 bg-masthead border-t border-ink rule-double">
      <div className="mx-auto max-w-[1280px] px-3 min-[360px]:px-4 sm:px-6 flex items-center justify-between gap-2 sm:gap-3">
        {/* desktop nav */}
        <div className="hidden lg:flex flex-wrap items-baseline">
          {NAV.map((g) => {
            const act = isActive(g);
            const isOpen = open === g.label;
            return (
              <div
                key={g.label}
                className="relative"
                onMouseEnter={() => setOpen(g.items ? g.label : "")}
                onMouseLeave={() => setOpen("")}
              >
                {g.href ? (
                  <Link
                    href={g.href}
                    className={`inline-block px-2.5 xl:px-4 py-[13px] font-sans text-[16px] hover:text-accent hover:no-underline ${
                      act ? "font-bold text-ink" : "font-normal text-body-2"
                    }`}
                  >
                    {g.label}
                  </Link>
                ) : (
                  <button
                    onClick={() => setOpen(isOpen ? "" : g.label)}
                    aria-expanded={isOpen}
                    className={`px-2.5 xl:px-4 py-[13px] font-sans text-[16px] bg-transparent border-0 cursor-pointer hover:text-accent ${
                      act ? "font-bold text-ink" : "font-normal text-body-2"
                    }`}
                  >
                    {g.label} <span className="text-[14px] text-meta">{isOpen ? "−" : "+"}</span>
                  </button>
                )}
                {g.items && isOpen && (
                  <div className="absolute top-full left-0 z-50 min-w-[240px] bg-paper border border-ink fade-up-fast">
                    {g.items.map(([label, href]) => (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => setOpen("")}
                        className={`block text-left px-5 py-[13px] font-sans text-[18px] text-ink border-b border-rule last:border-b-0 hover:bg-surface-alt hover:no-underline ${
                          pathname === href.split("#")[0] ? "bg-masthead" : ""
                        }`}
                      >
                        {label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* mobile toggle */}
        <button
          className="lg:hidden font-sans font-bold text-[16px] py-3 pr-2 min-h-[44px] bg-transparent border-0 cursor-pointer whitespace-nowrap"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          aria-label="Toggle menu"
        >
          {mobileOpen ? "✕ CLOSE" : "☰ MENU"}
        </button>

        {/* right actions */}
        <div className="flex gap-2 min-[360px]:gap-3 sm:gap-4 lg:gap-3 xl:gap-[22px] py-[9px] font-sans text-[16px] items-center">
          <ThemeToggle className="-mx-1.5" />
          <Link
            href="/cart"
            className="text-body-2 inline-flex items-center gap-[7px] min-h-[44px] hover:underline underline-offset-4"
          >
            CART
            {cartCount > 0 && (
              <span className="bg-ink text-paper px-2 border border-ink text-[16px]">
                {cartCount}
              </span>
            )}
          </Link>
          {user ? (
            // Account menu. The wrapper is as tall as the bar, so the pointer can travel
            // from the label down into the menu without leaving it.
            <div
              className="relative hidden sm:block -my-[9px] py-[9px]"
              onMouseEnter={() => setOpen("account")}
              onMouseLeave={() => setOpen("")}
            >
              <button
                type="button"
                onClick={() => setOpen(open === "account" ? "" : "account")}
                aria-expanded={open === "account"}
                aria-haspopup="true"
                className="min-h-[44px] whitespace-nowrap bg-transparent border-0 cursor-pointer font-sans text-[16px] text-body-2 hover:text-accent"
              >
                MY DESK{" "}
                <span className="text-[14px] text-meta">{open === "account" ? "−" : "+"}</span>
              </button>
              {open === "account" && (
                <div className="absolute top-full right-0 z-50 min-w-[240px] bg-paper border border-ink fade-up-fast">
                  <Link href="/desk" onClick={() => setOpen("")} className={MENU_ITEM}>
                    My Desk
                  </Link>
                  <Link href="/desk/profile" onClick={() => setOpen("")} className={MENU_ITEM}>
                    Profile &amp; passkeys
                  </Link>
                  {user.isStaff && (
                    <Link href="/staff" onClick={() => setOpen("")} className={MENU_ITEM}>
                      Staff console
                    </Link>
                  )}
                  <form action={logoutAction}>
                    <button
                      type="submit"
                      className={`${MENU_ITEM} border-b-0 bg-transparent border-x-0 border-t-0 cursor-pointer font-bold`}
                    >
                      Log out
                    </button>
                  </form>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="text-body-2 hover:underline underline-offset-4 hidden sm:inline"
            >
              LOG IN
            </Link>
          )}
          <Link
            href="/report"
            className="px-2.5 min-[360px]:px-3.5 sm:px-4 py-[9px] font-sans text-[14px] tracking-[.05em] whitespace-nowrap bg-ink text-paper border border-ink hover:bg-action-hover hover:no-underline"
          >
            REPORT A SCAM
          </Link>
        </div>
      </div>

      {/* mobile menu */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-rule bg-paper max-h-[70vh] overflow-y-auto">
          {NAV.map((g) => (
            <div key={g.label} className="border-b border-rule">
              {g.href ? (
                <Link
                  href={g.href}
                  className="block px-6 py-3.5 font-sans font-bold text-[16px] text-ink"
                  onClick={() => setMobileOpen(false)}
                >
                  {g.label}
                </Link>
              ) : (
                <div className="py-2">
                  <div className="px-6 py-1.5 eyebrow">{g.label}</div>
                  {g.items?.map(([label, href]) => (
                    <Link
                      key={href}
                      href={href}
                      className="block px-8 py-3 font-sans text-[16px] text-body-2"
                      onClick={() => setMobileOpen(false)}
                    >
                      {label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
          <div className="px-6 py-2 flex flex-wrap gap-x-6">
            <Link
              href={user ? "/desk" : "/login"}
              className="py-3 font-sans font-bold text-[16px]"
              onClick={() => setMobileOpen(false)}
            >
              {user ? "MY DESK" : "LOG IN"}
            </Link>
            <Link
              href="/subscribe"
              className="py-3 font-sans font-bold text-[16px]"
              onClick={() => setMobileOpen(false)}
            >
              SUBSCRIBE
            </Link>
            {user?.isStaff && (
              <Link
                href="/staff"
                className="py-3 font-sans font-bold text-[16px]"
                onClick={() => setMobileOpen(false)}
              >
                STAFF
              </Link>
            )}
            {user && (
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="py-3 font-sans font-bold text-[16px] text-ink bg-transparent border-0 cursor-pointer"
                >
                  LOG OUT
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
