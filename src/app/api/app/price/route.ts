import type { NextRequest } from "next/server";

// Bitcoin's price in the reader's own currency, for the app and its price widget.
// The site asks CoinGecko on the apps' behalf and keeps each answer for two minutes,
// so thousands of phones do not each hit a rate-limited public API.

const CURRENCIES = [
  "usd", "eur", "gbp", "inr", "jpy", "aud", "cad", "chf", "cny", "brl", "mxn", "ngn",
  "zar", "aed", "sar", "sgd", "hkd", "krw", "try", "rub", "idr", "php", "thb", "vnd",
  "pkr", "bdt", "pln", "sek", "nok", "dkk", "nzd", "ars", "uah", "ils", "myr",
] as const;

export async function GET(request: NextRequest) {
  const asked = (request.nextUrl.searchParams.get("currency") ?? "usd").toLowerCase();
  const currency = (CURRENCIES as readonly string[]).includes(asked) ? asked : "usd";

  try {
    const res = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=${currency}&include_24hr_change=true`,
      { signal: AbortSignal.timeout(5000), next: { revalidate: 120 } },
    );
    if (!res.ok) throw new Error(String(res.status));
    const data: { bitcoin?: Record<string, number> } = await res.json();
    const price = data.bitcoin?.[currency];
    if (typeof price !== "number") throw new Error("no price");
    return Response.json(
      {
        currency: currency.toUpperCase(),
        price,
        changePct24h: data.bitcoin?.[`${currency}_24h_change`] ?? null,
        currencies: CURRENCIES.map((c) => c.toUpperCase()),
      },
      { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600" } },
    );
  } catch {
    return Response.json({ error: "Price unavailable right now." }, { status: 503 });
  }
}
