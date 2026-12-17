import type { Metadata } from "next";
import SiteLayout from "./(site)/layout";
import { NotFoundContent } from "@/components/site/NotFoundContent";

// The 404 for an address that matches no route at all. It sits directly under the root
// layout, outside the (site) group, so it wraps itself in the site layout to get the
// ticker, header and footer. A notFound() raised by a page inside the site (a story,
// database entry or product that does not exist) is handled by (site)/not-found.tsx,
// which is already inside that layout and must not add it again.

export const metadata: Metadata = {
  title: "404 — Page Not Found",
  description: "There is no page at this address on BTCSCAM.COM.",
  // Next.js adds its own noindex to a 404; this keeps the site-wide "index" tag from
  // sitting next to it and contradicting it.
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <SiteLayout>
      <NotFoundContent />
    </SiteLayout>
  );
}
