import Link from "next/link";
import type { ReactNode } from "react";

// ─── Kicker: the small all-caps label (see .kicker in globals.css) ───
export function Kicker({
  children,
  color = "ink",
  className = "",
}: {
  children: ReactNode;
  color?: "ink" | "orange" | "accent" | "red" | "muted" | "green" | "brand";
  className?: string;
}) {
  const c = {
    ink: "text-ink",
    // "orange" historically meant the accent; v4 splits brand (logo-only) from accent links
    orange: "text-accent",
    accent: "text-accent",
    brand: "text-brand",
    red: "text-danger",
    muted: "text-meta",
    green: "text-safe",
  }[color];
  return <span className={`kicker ${c} ${className}`}>{children}</span>;
}

// ─── Chip / tag: 3px 9px · 700 14px (v4 recipe) ───
export function Tag({
  children,
  tone = "black",
  className = "",
}: {
  children: ReactNode;
  tone?:
    | "black"
    | "red"
    | "red-soft"
    | "green"
    | "warn"
    | "neutral"
    | "outline"
    | "paper"
    | "orange";
  className?: string;
}) {
  const tones: Record<string, string> = {
    black: "bg-ink text-paper",
    red: "bg-danger text-white",
    "red-soft": "bg-danger-soft text-danger-soft-fg",
    green: "bg-safe text-white",
    warn: "bg-warn text-warn-fg",
    neutral: "bg-surface-alt text-meta",
    paper: "bg-paper text-ink border border-rule",
    outline: "bg-transparent text-ink border border-ink",
    // legacy alias — v4 forbids orange chips; map to ink
    orange: "bg-ink text-paper",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-[3px] font-sans font-bold text-[11px] leading-[1.3] tracking-[.08em] uppercase whitespace-nowrap ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

// v4 severity chips: CRITICAL solid red/white · HIGH soft red · MEDIUM sand · LOW dim
const SEVERITY_TONE: Record<string, "red" | "red-soft" | "neutral" | "black"> = {
  critical: "red",
  high: "red-soft",
  medium: "neutral",
  elevated: "neutral",
  low: "neutral",
};

export function SeverityTag({ severity }: { severity: string }) {
  if (!severity || severity === "none") return null;
  return <Tag tone={SEVERITY_TONE[severity.toLowerCase()] ?? "neutral"}>{severity}</Tag>;
}

// ─── Buttons (v4 recipes) ───
// primary  = ink solid, hover #3A3833
// ghost    = transparent, 1px ink border, hover fill ink
// quiet    = borderless, hover surface-alt
// danger   = red outline text
type BtnCommon = {
  children: ReactNode;
  variant?: "primary" | "brand" | "ghost" | "quiet" | "danger" | "dark" | "outline";
  size?: "sm" | "md" | "lg";
  className?: string;
  full?: boolean;
};

function btnClasses({ variant = "primary", size = "md", full }: BtnCommon) {
  const variants: Record<string, string> = {
    primary: "bg-ink text-paper border border-ink hover:bg-action-hover",
    // Bitcoin orange with dark text: the header's Report button and the one action on a dark band.
    brand: "bg-brand text-ink border border-brand hover:brightness-95",
    ghost: "bg-transparent text-ink border border-ink hover:bg-ink hover:text-paper",
    quiet: "bg-transparent text-body-2 border border-transparent hover:bg-surface-alt hover:text-ink",
    danger: "bg-transparent text-danger border border-danger hover:bg-danger hover:text-white",
    // legacy aliases
    dark: "bg-ink text-paper border border-ink hover:bg-action-hover",
    outline: "bg-transparent text-ink border border-ink hover:bg-ink hover:text-paper",
  };
  const sizes: Record<string, string> = {
    sm: "min-h-9 px-3.5 py-1.5 text-[14px]",
    md: "min-h-11 px-5 py-2 text-[15px]",
    lg: "min-h-12 px-6 py-2.5 text-[16px]",
  };
  return `inline-flex items-center justify-center gap-2 font-sans font-semibold text-center cursor-pointer hover:no-underline ${
    variants[variant]
  } ${sizes[size]} ${full ? "w-full" : ""}`;
}

export function ButtonLink({ href, ...props }: BtnCommon & { href: string }) {
  return (
    <Link href={href} className={`${btnClasses(props)} ${props.className ?? ""}`}>
      {props.children}
    </Link>
  );
}

export function Button({
  type = "button",
  disabled,
  name,
  value,
  onClick,
  ...props
}: BtnCommon & {
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  name?: string;
  value?: string;
  /** Only from client components: a server component cannot pass a function. */
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
}) {
  return (
    <button
      type={type}
      name={name}
      value={value}
      disabled={disabled}
      onClick={onClick}
      className={`${btnClasses(props)} disabled:opacity-50 disabled:cursor-not-allowed ${
        props.className ?? ""
      }`}
    >
      {props.children}
    </button>
  );
}

// ─── Section header: serif title on an ink rule, optional "see all" link ───
export function SectionHeader({
  title,
  action,
  className = "",
}: {
  title: string;
  action?: { label: string; href: string };
  className?: string;
}) {
  return (
    <div className={`flex items-end justify-between gap-4 border-b border-rule mb-5 ${className}`}>
      {/* The orange rule under the title sits on top of the hairline. */}
      <h2 className="-mb-px min-w-0 border-b-2 border-brand pb-2.5 font-display text-[22px] sm:text-[24px] text-ink">
        {title}
      </h2>
      {action && (
        <Link
          href={action.href}
          className="shrink-0 pb-2.5 text-[14px] font-semibold text-accent hover:underline underline-offset-4"
        >
          {action.label} →
        </Link>
      )}
    </div>
  );
}

// ─── Media block: flat surface-alt, or a real image when src is set (v4) ───
export function MediaPlaceholder({
  label,
  src,
  alt,
  ratio = "16/9",
  dark = false,
  className = "",
}: {
  label: string;
  src?: string | null;
  alt?: string;
  ratio?: string;
  dark?: boolean;
  className?: string;
}) {
  if (src) {
    return (
      <div
        // Many covers are near-black; in the dark theme a hairline keeps their edge visible.
        className={`overflow-hidden bg-surface-alt bg-cover bg-center dark:ring-1 dark:ring-white/10 ${className}`}
        style={{ aspectRatio: ratio, backgroundImage: `url(${src})` }}
        role="img"
        aria-label={alt ?? label.replace(/[[\]]/g, "").trim()}
      />
    );
  }
  return (
    <div
      className={`${dark ? "hatch-dark" : "bg-surface-alt"} flex items-center justify-center overflow-hidden ${className}`}
      style={{ aspectRatio: ratio }}
      role="img"
      aria-label={label.replace(/[[\]]/g, "").trim()}
    >
      <span className={`eyebrow px-3 text-center ${dark ? "text-faint" : ""}`}>{label}</span>
    </div>
  );
}

// ─── Stat block (dark, mono numerals — v4 "FROM THE DATABASE") ───
export function StatBlock({
  label,
  value,
  sub,
  tone = "ink",
  dark = false,
}: {
  label: string;
  value: ReactNode;
  sub?: string;
  tone?: "ink" | "red" | "orange" | "accent";
  dark?: boolean;
}) {
  if (dark) {
    return (
      <div className="bg-dark p-6">
        <div className="kicker text-faint">{label}</div>
        <div className="mt-2 font-display text-[40px] leading-none text-paper">{value}</div>
        {sub && <div className="mt-2 text-[14px] leading-[1.5] text-ticker">{sub}</div>}
      </div>
    );
  }
  const vc = { ink: "text-ink", red: "text-danger", orange: "text-accent", accent: "text-accent" }[
    tone
  ];
  return (
    <div className="border border-rule bg-card p-5">
      <div className="eyebrow mb-1.5">{label}</div>
      <div className={`font-display text-[32px] leading-none ${vc}`}>{value}</div>
      {sub && <div className="text-[14px] text-meta mt-1">{sub}</div>}
    </div>
  );
}

// ─── Avatar: paper square, 1px ink border, 700 Geist initials (v4) ───
export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span
      className="inline-flex items-center justify-center rounded-full bg-surface-alt text-ink font-sans font-bold shrink-0"
      style={{ width: size, height: size, fontSize: Math.max(12, size * 0.36) }}
    >
      {initials}
    </span>
  );
}

// ─── Empty state ───
export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="border border-dashed border-line-strong bg-surface-dim px-6 py-12 text-center">
      <p className="font-display text-[24px] text-ink">{title}</p>
      {hint && <p className="text-[16px] text-meta mt-2 max-w-md mx-auto">{hint}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

// ─── Content shell: one page width everywhere; `narrow` is the reading column ───
export function Container({
  children,
  className = "",
  narrow = false,
}: {
  children: ReactNode;
  className?: string;
  /** Kept for old call sites: every page is the same width now. */
  wide?: boolean;
  narrow?: boolean;
}) {
  return <div className={`page ${narrow ? "!max-w-[820px]" : ""} ${className}`}>{children}</div>;
}

// ─── Breadcrumbs ───
export type Crumb = { label: string; href?: string };

export function Breadcrumbs({ items, className = "" }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={`text-[13px] text-meta ${className}`}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((c, i) => (
          <li key={`${i}-${c.label}`} className="flex items-center gap-2 min-w-0">
            {i > 0 && (
              <span aria-hidden="true" className="text-line-strong">
                /
              </span>
            )}
            {c.href ? (
              <Link href={c.href} className="hover:text-ink hover:underline underline-offset-4">
                {c.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-ink truncate">
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

// ─── Page header (every interior page): crumbs, label, serif title, standfirst ───
export function PageHeader({
  kicker,
  title,
  lede,
  crumbs,
  aside,
  children,
}: {
  kicker?: string;
  title: string;
  lede?: ReactNode;
  crumbs?: Crumb[];
  /** Sits to the right of the title on wide screens: a button, a figure, a note. */
  aside?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="border-b border-rule pb-8 mb-10 fade-up">
      {crumbs && <Breadcrumbs items={crumbs} className="mb-5" />}
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div className="min-w-0 max-w-[720px]">
          {kicker && (
            <div className="kicker text-accent mb-3 flex items-center gap-2">
              <span aria-hidden="true" className="inline-block h-2 w-2 flex-none bg-brand" />
              {kicker}
            </div>
          )}
          <h1
            className="font-display text-ink"
            style={{ fontSize: "clamp(32px,4.2vw,48px)", lineHeight: 1.1, textWrap: "balance" }}
          >
            {title}
          </h1>
          {lede && (
            <p className="mt-4 text-[18px] leading-[1.6] text-body-2" style={{ textWrap: "pretty" }}>
              {lede}
            </p>
          )}
        </div>
        {aside && <div className="shrink-0 max-w-full">{aside}</div>}
      </div>
      {children && <div className="mt-6">{children}</div>}
    </header>
  );
}

// ─── Filter chip: a link that narrows a list ───
export function FilterChip({
  href,
  label,
  active = false,
  count,
}: {
  href: string;
  label: string;
  active?: boolean;
  count?: number;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={`inline-flex min-h-9 items-center gap-1.5 px-3.5 py-1.5 text-[14px] font-medium border hover:no-underline ${
        active
          ? "bg-ink text-paper border-ink"
          : "bg-card text-body-2 border-rule hover:border-ink hover:text-ink"
      }`}
    >
      {/* Sentence case whatever the stored value: "pig butchering" reads "Pig butchering". */}
      <span className="inline-block first-letter:uppercase">{label}</span>
      {count !== undefined && (
        <span className={`text-[12px] ${active ? "text-paper/70" : "text-faint"}`}>{count}</span>
      )}
    </Link>
  );
}

// ─── Pagination: newer / older with the page count between ───
export function Pagination({
  page,
  pageCount,
  hrefFor,
}: {
  page: number;
  pageCount: number;
  hrefFor: (page: number) => string;
}) {
  if (pageCount <= 1) return null;
  const cell =
    "inline-flex min-h-11 items-center px-4 text-[15px] font-semibold border border-rule bg-card";
  return (
    <nav aria-label="Pages" className="mt-10 flex items-center justify-between gap-4">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className={`${cell} text-ink hover:border-ink hover:no-underline`}>
          ← Newer
        </Link>
      ) : (
        <span className={`${cell} text-faint opacity-60`}>← Newer</span>
      )}
      <span className="text-[14px] text-meta">
        Page {page} of {pageCount}
      </span>
      {page < pageCount ? (
        <Link href={hrefFor(page + 1)} className={`${cell} text-ink hover:border-ink hover:no-underline`}>
          Older →
        </Link>
      ) : (
        <span className={`${cell} text-faint opacity-60`}>Older →</span>
      )}
    </nav>
  );
}
