// Site navigation: the one source for the header menus, the phone menu and the footer.
// Grouped by what a visitor came to do, not by how the newsroom is organised.

export type NavLink = { label: string; href: string; note?: string };
export type NavGroup = { label: string; href?: string; children?: NavLink[] };

export const PRIMARY_NAV: NavGroup[] = [
  {
    label: "Check",
    children: [
      { label: "Scam Database", href: "/database", note: "Every verified scam, searchable" },
      { label: "Active Alerts", href: "/alerts", note: "What is dangerous right now" },
      { label: "Wallet Test", href: "/wallet-test", note: "Check an address or domain before you send" },
      {
        label: "Official Wallet Sites",
        href: "/official-wallet-sites",
        note: "The real web address of each wallet maker",
      },
    ],
  },
  {
    label: "Newsroom",
    children: [
      { label: "Latest News", href: "/news", note: "Reporting as it is filed" },
      { label: "Magazine", href: "/magazine", note: "Long-form investigations" },
      { label: "ScamCast", href: "/scamcast", note: "The podcast and video desk" },
      { label: "The Rug Report", href: "/rug-report", note: "The weekly newsletter" },
      { label: "Archive", href: "/archive", note: "Every story and past alert, by month" },
    ],
  },
  {
    label: "Community",
    children: [
      { label: "Forum", href: "/forum", note: "Compare notes with other watchers" },
      { label: "Sting Operations", href: "/sting-operations", note: "Scammers, baited and documented" },
      { label: "Gatherings", href: "/gatherings", note: "Meet-ups and events" },
      { label: "Scam Art", href: "/scam-art", note: "The gallery" },
    ],
  },
  {
    label: "Get Help",
    children: [
      { label: "Report a Scam", href: "/report", note: "Tell us what you have seen" },
      { label: "Consultation", href: "/consultation", note: "Talk to the desk after a loss" },
    ],
  },
  {
    label: "Support",
    children: [
      { label: "Donate", href: "/donate", note: "Reader-funded, crypto only" },
      { label: "Store", href: "/store", note: "Merch that pays for moderation" },
      { label: "Track an Order", href: "/track", note: "Look up a store order" },
      { label: "Film Fundraiser", href: "/film-fundraiser", note: "Back the documentary" },
      { label: "For Satoshi", href: "/for-satoshi", note: "Why we do this" },
    ],
  },
  { label: "About", href: "/about" },
  { label: "Store", href: "/store" },
];

export const FOOTER_NAV: { heading: string; links: NavLink[] }[] = [
  ...PRIMARY_NAV.filter((g) => g.children).map((g) => ({
    heading: g.label,
    links: g.children!.map(({ label, href }) => ({ label, href })),
  })),
];

export const FOOTER_META: NavLink[] = [
  { label: "About", href: "/about" },
  { label: "Subscribe", href: "/subscribe" },
  { label: "Archive", href: "/archive" },
  { label: "Staff", href: "/staff" },
];
