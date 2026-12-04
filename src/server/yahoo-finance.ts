import "server-only";

import { unstable_cache } from "next/cache";
import YahooFinance from "yahoo-finance2";

import {
  deserializeQuote,
  pickYahooQuote,
  serializeQuote,
  yahooTickerCandidates,
  type InvestmentMarketQuote,
  type SerializedMarketQuote,
  type YahooQuoteLike,
} from "@/lib/quote-sources";

const yahooFinance = new YahooFinance({
  suppressNotices: ["yahooSurvey"],
});

const quoteFields = [
  "currency",
  "longName",
  "quoteType",
  "regularMarketPrice",
  "regularMarketTime",
  "shortName",
  "symbol",
];

const YAHOO_REVALIDATE_SECONDS = 5 * 60;
const YAHOO_TIMEOUT_MS = 5_000;

export async function getYahooInvestmentMarketQuotes(
  tickerSymbols: string[],
): Promise<Map<string, InvestmentMarketQuote>> {
  if (tickerSymbols.length === 0) return new Map();

  const sortedTickers = [...tickerSymbols].sort();
  const serialized = await getCachedYahooQuotes(sortedTickers);

  return new Map(
    Object.entries(serialized).map(([ticker, quote]) => [
      ticker,
      deserializeQuote(quote),
    ]),
  );
}

/**
 * One batched Yahoo request for every candidate symbol (TICKER, TICKER.NS,
 * TICKER.BO) instead of up to three sequential requests per ticker, cached
 * for five minutes in the Next.js data cache.
 */
const getCachedYahooQuotes = unstable_cache(
  async (tickerSymbols: string[]) => {
    const candidates = [
      ...new Set(tickerSymbols.flatMap(yahooTickerCandidates)),
    ];
    const rawQuotes = await fetchYahooQuotes(candidates);
    const bySymbol = new Map<string, YahooQuoteLike>();

    for (const quote of rawQuotes) {
      if (typeof quote.symbol === "string") {
        bySymbol.set(quote.symbol.toUpperCase(), quote);
      }
    }

    const result: Record<string, SerializedMarketQuote> = {};
    for (const ticker of tickerSymbols) {
      const quote = pickYahooQuote(ticker, bySymbol);
      if (quote) result[ticker] = serializeQuote(quote);
    }

    return result;
  },
  ["yahoo-quotes-v1"],
  { revalidate: YAHOO_REVALIDATE_SECONDS, tags: ["market-quotes"] },
);

async function fetchYahooQuotes(symbols: string[]): Promise<YahooQuoteLike[]> {
  if (symbols.length === 0) return [];

  try {
    const request = yahooFinance.quote(
      symbols,
      { fields: quoteFields, return: "array" },
      {
        fetchOptions: { signal: AbortSignal.timeout(YAHOO_TIMEOUT_MS) },
        validateResult: false,
      },
    ) as Promise<unknown>;
    const result = await withTimeout(request, YAHOO_TIMEOUT_MS + 1_000);

    return Array.isArray(result) ? (result as YahooQuoteLike[]) : [];
  } catch {
    return [];
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number) {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Timed out after ${ms}ms`)),
      ms,
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}
