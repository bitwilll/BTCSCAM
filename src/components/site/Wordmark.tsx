import Link from "next/link";

// Wordmark: Fraunces 600, orange BTC + SCAM with a red line struck through it.
// `onDark` is for near-black surfaces (the footer), where SCAM has to be light.
export function Wordmark({
  size = "md",
  withCom = false,
  asLink = true,
  onDark = false,
}: {
  size?: "sm" | "md" | "lg";
  withCom?: boolean;
  asLink?: boolean;
  onDark?: boolean;
}) {
  const px = { sm: 22, md: 28, lg: 36 }[size];
  const inner = (
    <span className="inline-flex items-baseline" style={{ letterSpacing: "-0.03em" }}>
      <span className="font-display text-brand" style={{ fontSize: px, lineHeight: 1 }}>
        BTC
      </span>
      <span
        className={`font-display strike-scam ${onDark ? "text-paper" : "text-ink"}`}
        style={{ fontSize: px, lineHeight: 1, textDecorationThickness: Math.max(2, Math.round(px / 10)) }}
      >
        SCAM
      </span>
      {withCom && (
        <span
          className={`font-sans ml-1.5 ${onDark ? "text-faint" : "text-meta"}`}
          style={{ fontSize: Math.round(px / 2.2), letterSpacing: "0.02em" }}
        >
          .com
        </span>
      )}
    </span>
  );
  if (!asLink) return inner;
  return (
    <Link href="/" aria-label="BTCSCAM.COM home" className="inline-block hover:no-underline">
      {inner}
    </Link>
  );
}
