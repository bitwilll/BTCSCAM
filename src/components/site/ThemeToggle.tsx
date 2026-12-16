"use client";

import { useSyncExternalStore } from "react";
import { THEME_KEY } from "@/lib/theme";

// Light / dark switch. The theme lives in <html data-theme>, which the inline script in
// app/layout.tsx sets before the first paint (saved choice, else the device setting).
// This button only flips that attribute; the colours themselves are in globals.css.

type Theme = "light" | "dark";

const DARK_QUERY = "(prefers-color-scheme: dark)";
const deviceTheme = (): Theme => (window.matchMedia(DARK_QUERY).matches ? "dark" : "light");

function savedTheme(): Theme | null {
  try {
    const s = localStorage.getItem(THEME_KEY);
    return s === "dark" || s === "light" ? s : null;
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  const root = document.documentElement;
  const observer = new MutationObserver(onChange);
  observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  // A visitor who has not picked a theme keeps following their device as it changes.
  const media = window.matchMedia(DARK_QUERY);
  const onDevice = () => {
    if (!savedTheme()) root.setAttribute("data-theme", deviceTheme());
  };
  media.addEventListener("change", onDevice);
  return () => {
    observer.disconnect();
    media.removeEventListener("change", onDevice);
  };
}

const current = (): Theme =>
  document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
const onServer = (): Theme => "light";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useSyncExternalStore(subscribe, current, onServer);
  const next: Theme = theme === "dark" ? "light" : "dark";

  const toggle = () => {
    document.documentElement.setAttribute("data-theme", next);
    try {
      // Only remember a choice that differs from the device setting. Switching back to
      // what the device asks for means "follow my device" again.
      if (next === deviceTheme()) localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, next);
    } catch {
      // Private mode or blocked storage: the switch still works for this page view.
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      className={`inline-grid h-11 w-10 flex-none cursor-pointer place-items-center border-0 bg-transparent text-body-2 hover:text-ink ${className}`}
    >
      {/* Both icons are in the markup and CSS picks one, so the right icon shows before
          this component hydrates. */}
      <svg
        className="dark:hidden"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5a8.6 8.6 0 1 0 10.7 10.7Z" />
      </svg>
      <svg
        className="hidden dark:block"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4.2" />
        <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" />
      </svg>
    </button>
  );
}
