import "server-only";

import {
  parseMfapiLatest,
  type InvestmentMarketQuote,
  type MfapiLatestResponse,
} from "@/lib/quote-sources";

const mfapiBaseUrl = "https://api.mfapi.in";
/** NAVs are published once a day; 30 minutes keeps pages fast and fresh. */
const MFAPI_REVALIDATE_SECONDS = 30 * 60;
const MFAPI_TIMEOUT_MS = 4_000;

export async function getMfapiInvestmentMarketQuotes(
  schemeCodes: string[],
): Promise<Map<string, InvestmentMarketQuote>> {
  const entries = await Promise.all(
    schemeCodes.map(
      async (schemeCode) =>
        [schemeCode, await getMfapiLatestQuote(schemeCode)] as const,
    ),
  );

  const quotes = new Map<string, InvestmentMarketQuote>();
  for (const [schemeCode, quote] of entries) {
    if (quote) quotes.set(schemeCode, quote);
  }

  return quotes;
}

async function getMfapiLatestQuote(
  schemeCode: string,
): Promise<InvestmentMarketQuote | null> {
  try {
    // Cached in the Next.js data cache (shared across requests and, on
    // Vercel, across function instances) and bounded by a timeout so a slow
    // upstream cannot stall page rendering.
    const response = await fetch(
      `${mfapiBaseUrl}/mf/${encodeURIComponent(schemeCode)}/latest`,
      {
        next: {
          revalidate: MFAPI_REVALIDATE_SECONDS,
          tags: ["market-quotes"],
        },
        signal: AbortSignal.timeout(MFAPI_TIMEOUT_MS),
      },
    );

    if (!response.ok) return null;

    return parseMfapiLatest(
      (await response.json()) as MfapiLatestResponse,
      schemeCode,
    );
  } catch {
    return null;
  }
}
