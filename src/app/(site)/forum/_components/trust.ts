// Trust Score helpers — TS 0–100 derived from stored reputation.
export function trustScore(reputation?: number | null): number {
  return Math.max(0, Math.min(100, reputation ?? 0));
}

// Tier ladder. Sentence case: the site keeps capitals for small labels only.
export function trustTier(ts: number): string {
  return ts >= 90 ? "Guardian" : ts >= 70 ? "Sentinel" : ts >= 40 ? "Verifier" : "Watchman";
}

export const TRUST_TITLE =
  "Trust Score 0–100 — earned through verified reports and confirmed replies";
