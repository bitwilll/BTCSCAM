import type { Metadata, Viewport } from "next";
import { Fraunces, Geist, IBM_Plex_Mono } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

// v4 faces: Fraunces 600 (headlines/titles ONLY) · Geist (all UI/body) ·
// IBM Plex Mono (addresses/txids/prices ONLY)
const fraunces = Fraunces({
  weight: "variable",
  axes: ["opsz"],
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
});

const geist = Geist({
  weight: ["400", "500", "700", "900"],
  variable: "--font-geist",
  subsets: ["latin"],
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  weight: ["500", "600", "700"],
  variable: "--font-plex-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "BTCSCAM.COM — Community-Verified Scam Intelligence",
    template: "%s · BTCSCAM.COM",
  },
  description:
    "Expose scams, verify reports, protect the community. Independent crypto-scam intelligence, alerts, and a community-run database. Not financial advice — verify everything.",
  metadataBase: new URL("https://btcscam.com"),
  openGraph: {
    title: "BTCSCAM.COM — Community-Verified Scam Intelligence",
    description: "Expose scams, verify reports, protect the community.",
    siteName: "BTCSCAM.COM",
    type: "website",
  },
  robots: { index: true, follow: true },
};

// The colour a phone gives the browser bar around the page: the site's charcoal.
export const viewport: Viewport = {
  themeColor: "#131210",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // Dark is the default. THEME_SCRIPT switches data-theme to "light" before the first
    // paint for a visitor who chose light, so the server's "dark" may not match: hence
    // the suppression.
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${fraunces.variable} ${geist.variable} ${plexMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-paper text-ink">
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
