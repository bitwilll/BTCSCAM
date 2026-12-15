// The official web address for each wallet on /official-wallet-sites, and the
// matcher behind that page's link checker.
//
// How an address gets on this list: it has to pass two independent checks on the
// same day. (1) The site answers at that address. (2) The maker's own GitHub
// organisation or repository, or its App Store developer listing, names that
// address as its website. `via` records which second source was used.
//
// When you re-check, update CHECKED_ON. Never add an address from a search
// result, an advert or a message: those are exactly where the fakes live.

export const CHECKED_ON = "2026-12-16";

export type WalletSite = {
  name: string;
  /** Company behind the wallet, when the name alone does not say it. */
  maker?: string;
  kind: "hardware" | "software";
  /** The address to type. */
  domain: string;
  /** Other addresses that belong to the same maker (shop, support, older domain). */
  also?: string[];
  note?: string;
  via: "github" | "appstore";
};

export const WALLET_SITES: WalletSite[] = [
  // ── hardware ──
  { name: "Ledger", kind: "hardware", domain: "ledger.com", also: ["shop.ledger.com", "support.ledger.com"], via: "github" },
  { name: "Trezor", kind: "hardware", domain: "trezor.io", also: ["suite.trezor.io"], via: "github" },
  { name: "Keystone", kind: "hardware", domain: "keyst.one", also: ["shop.keyst.one", "guide.keyst.one", "blog.keyst.one"], via: "github" },
  { name: "COLDCARD", maker: "Coinkite", kind: "hardware", domain: "coldcard.com", also: ["coinkite.com", "store.coinkite.com"], via: "github" },
  { name: "BitBox", kind: "hardware", domain: "bitbox.swiss", also: ["shop.bitbox.swiss", "support.bitbox.swiss"], via: "github" },
  { name: "Blockstream Jade", maker: "Blockstream", kind: "hardware", domain: "blockstream.com", also: ["store.blockstream.com", "help.blockstream.com"], via: "github" },
  { name: "Passport", maker: "Foundation", kind: "hardware", domain: "foundation.xyz", also: ["docs.foundation.xyz"], via: "github" },
  { name: "Tangem", kind: "hardware", domain: "tangem.com", via: "github" },
  { name: "SafePal", kind: "hardware", domain: "safepal.com", via: "appstore" },
  { name: "OneKey", kind: "hardware", domain: "onekey.so", via: "github" },
  { name: "ELLIPAL", kind: "hardware", domain: "ellipal.com", via: "github" },
  { name: "NGRAVE", kind: "hardware", domain: "ngrave.io", via: "github" },
  { name: "GridPlus Lattice", maker: "GridPlus", kind: "hardware", domain: "gridplus.io", via: "github" },
  { name: "Bitkey", kind: "hardware", domain: "bitkey.world", via: "github" },
  { name: "Cypherock", kind: "hardware", domain: "cypherock.com", via: "github" },
  { name: "SeedSigner", kind: "hardware", domain: "seedsigner.com", via: "github" },
  { name: "CoolWallet", kind: "hardware", domain: "coolwallet.io", via: "github" },
  { name: "D'CENT", kind: "hardware", domain: "dcentwallet.com", via: "github" },
  { name: "KeepKey", kind: "hardware", domain: "keepkey.com", via: "github" },

  // ── software ──
  {
    name: "MetaMask", kind: "software", domain: "metamask.io", also: ["metamask.com", "support.metamask.io"], via: "github",
    note: "metamask.io now forwards to metamask.com. Both belong to MetaMask.",
  },
  { name: "Trust Wallet", kind: "software", domain: "trustwallet.com", via: "github" },
  { name: "Phantom", kind: "software", domain: "phantom.com", also: ["phantom.app"], via: "appstore", note: "The older phantom.app forwards to phantom.com." },
  { name: "Exodus", kind: "software", domain: "exodus.com", via: "github" },
  { name: "Coinbase Wallet", maker: "Coinbase", kind: "software", domain: "wallet.coinbase.com", also: ["coinbase.com"], via: "appstore" },
  { name: "Rabby", kind: "software", domain: "rabby.io", via: "github" },
  { name: "Electrum", kind: "software", domain: "electrum.org", via: "github" },
  { name: "Sparrow", kind: "software", domain: "sparrowwallet.com", via: "github" },
  { name: "BlueWallet", kind: "software", domain: "bluewallet.io", via: "github" },
  { name: "Wasabi", kind: "software", domain: "wasabiwallet.io", via: "github" },
  { name: "Bitcoin Core", kind: "software", domain: "bitcoincore.org", via: "github" },
  { name: "Nunchuk", kind: "software", domain: "nunchuk.io", via: "appstore" },
  { name: "Casa", kind: "software", domain: "casa.io", via: "github" },
  { name: "Unchained", kind: "software", domain: "unchained.com", via: "github" },
  { name: "Specter", kind: "software", domain: "specter.solutions", via: "github" },
  { name: "Muun", kind: "software", domain: "muun.com", via: "github" },
  { name: "Phoenix", maker: "ACINQ", kind: "software", domain: "phoenix.acinq.co", also: ["acinq.co"], via: "github" },
  { name: "Solflare", kind: "software", domain: "solflare.com", via: "github" },
  { name: "Keplr", kind: "software", domain: "keplr.app", via: "github" },
  { name: "TronLink", kind: "software", domain: "tronlink.org", via: "github" },
  { name: "Leather", kind: "software", domain: "leather.io", via: "github" },
  { name: "Rainbow", kind: "software", domain: "rainbow.me", via: "github" },
  { name: "Atomic Wallet", kind: "software", domain: "atomicwallet.io", via: "github" },
  { name: "Zengo", kind: "software", domain: "zengo.com", via: "github" },
  { name: "MyEtherWallet", kind: "software", domain: "myetherwallet.com", via: "github" },
  { name: "Safe", kind: "software", domain: "safe.global", also: ["app.safe.global"], via: "github" },
];

export type ReportedFake = {
  domain: string;
  /** `name` of the wallet it imitates. */
  imitates: string;
  /** Our write-up. */
  href: string;
  reported: string;
};

// Only addresses BTCSCAM has reported on. Every entry needs a published article.
export const REPORTED_FAKES: ReportedFake[] = [
  {
    domain: "keystone-wallet.com",
    imitates: "Keystone",
    href: "/article/a-text-says-your-keystone-was-accessed-remotely-it-is-a-scam-built-on-octobers-b",
    reported: "December 2026",
  },
];

export type DomainVerdict =
  | { state: "invalid" }
  | { state: "official"; host: string; wallet: WalletSite }
  | { state: "reported"; host: string; fake: ReportedFake; wallet?: WalletSite }
  | { state: "lookalike"; host: string; wallet: WalletSite; disguised: boolean }
  | { state: "unknown"; host: string; disguised: boolean };

/** Pulls the host out of whatever was pasted: a full link, a bare domain, a link with a path. */
export function hostOf(input: string): string | null {
  const raw = input.trim().replace(/\s+/g, "");
  if (!raw) return null;
  try {
    // The URL parser is what a browser uses, so tricks such as
    // "https://ledger.com@evil.example" resolve to the host that would really load.
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    if (!host.includes(".") || /[^a-z0-9.-]/.test(host)) return null;
    return host;
  } catch {
    return null;
  }
}

const officialHosts = (w: WalletSite) => [w.domain, ...(w.also ?? [])];
const within = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

/** Distinctive words for a wallet: its name, and the first label of each address it owns. */
function brandWords(w: WalletSite): string[] {
  const words = new Set<string>();
  words.add(w.name.toLowerCase().replace(/[^a-z0-9]/g, ""));
  for (const h of officialHosts(w)) {
    const labels = h.split(".");
    // "wallet.coinbase.com" → coinbase; "phoenix.acinq.co" → phoenix and acinq
    for (const l of labels.slice(0, -1)) if (!GENERIC.has(l)) words.add(l);
  }
  return [...words].filter((x) => x.length >= 4);
}
const GENERIC = new Set(["www", "shop", "store", "support", "help", "docs", "blog", "guide", "app", "suite", "wallet"]);

function editDistanceAtMostOne(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

/** Undo the usual character swaps: "rn" for m, "vv" for w, digits standing in for letters. */
const deconfuse = (s: string) =>
  s.replace(/rn/g, "m").replace(/vv/g, "w").replace(/0/g, "o").replace(/1/g, "l").replace(/3/g, "e").replace(/5/g, "s");

/** Does this host borrow a wallet's name without being one of its addresses? */
function imitated(host: string): WalletSite | undefined {
  return imitatedIn(host) ?? imitatedIn(deconfuse(host));
}

function imitatedIn(host: string): WalletSite | undefined {
  const pieces = host.split(/[.-]/).filter(Boolean);
  const squashed = host.replace(/[^a-z0-9]/g, "");
  let best: { w: WalletSite; len: number } | undefined;
  for (const w of WALLET_SITES) {
    for (const word of brandWords(w)) {
      const hit =
        // long names: anywhere in the address, or one letter off a piece of it
        (word.length >= 6 && (squashed.includes(word) || pieces.some((p) => p.length >= 5 && editDistanceAtMostOne(p, word)))) ||
        // short names (casa, safe, muun): only as a whole piece, to avoid flagging "casablanca"
        (word.length < 6 && pieces.includes(word));
      if (hit && (!best || word.length > best.len)) best = { w, len: word.length };
    }
  }
  return best?.w;
}

export function checkWalletDomain(input: string): DomainVerdict {
  const host = hostOf(input);
  if (!host) return { state: "invalid" };

  const fake = REPORTED_FAKES.find((f) => within(host, f.domain));
  if (fake) return { state: "reported", host, fake, wallet: WALLET_SITES.find((w) => w.name === fake.imitates) };

  const official = WALLET_SITES.find((w) => officialHosts(w).some((d) => within(host, d)));
  if (official) return { state: "official", host, wallet: official };

  // "xn--" marks an address written with look-alike letters from another alphabet.
  const disguised = host.split(".").some((l) => l.startsWith("xn--"));
  const wallet = imitated(host);
  return wallet ? { state: "lookalike", host, wallet, disguised } : { state: "unknown", host, disguised };
}
