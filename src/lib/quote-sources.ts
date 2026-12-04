/**
 * Pure helpers for choosing and parsing market quote sources.
 *
 * - `mutual_fund` investments use MFAPI scheme codes (api.mfapi.in).
 * - `stock` investments (stocks and ETFs) use Yahoo Finance tickers. Indian
 *   symbols without an exchange suffix are also tried on NSE (.NS) and BSE (.BO).
 */
import type { InvestmentType } from "@/lib/investments";

export type QuoteSource = "mfapi" | "yahoo";

export type InvestmentMarketQuote = {
  currency: string | null;
  name: string | null;
  price: number;
  quoteType: string | null;
  regularMarketTime: Date | null;
  source: QuoteSource;
  sourceSymbol: string;
};

export type QuoteRequest = {
  investmentType: InvestmentType;
  tickerSymbol: string;
};

export function quoteSourceFor(investmentType: InvestmentType): QuoteSource {
  return investmentType === "mutual_fund" ? "mfapi" : "yahoo";
}

/** Splits investments into unique, trimmed identifiers per quote source. */
export function splitQuoteRequests(investments: QuoteRequest[]) {
  const yahooTickers = new Set<string>();
  const mfapiSchemeCodes = new Set<string>();

  for (const investment of investments) {
    const symbol = investment.tickerSymbol.trim();
    if (symbol.length === 0) continue;

    if (quoteSourceFor(investment.investmentType) === "mfapi") {
      mfapiSchemeCodes.add(symbol);
    } else {
      yahooTickers.add(symbol);
    }
  }

  return {
    mfapiSchemeCodes: [...mfapiSchemeCodes],
    yahooTickers: [...yahooTickers],
  };
}

/** Candidate Yahoo symbols in priority order for a user-entered ticker. */
export function yahooTickerCandidates(tickerSymbol: string) {
  const normalized = tickerSymbol.trim().toUpperCase();
  if (normalized.length === 0) return [];
  if (normalized.includes(".") || normalized.startsWith("^"))
    return [normalized];

  return [normalized, `${normalized}.NS`, `${normalized}.BO`];
}

export type YahooQuoteLike = {
  currency?: unknown;
  longName?: unknown;
  quoteType?: unknown;
  regularMarketPrice?: unknown;
  regularMarketTime?: unknown;
  shortName?: unknown;
  symbol?: unknown;
};

/**
 * Picks the first candidate symbol with a usable price from a batch of Yahoo
 * quotes keyed by symbol.
 */
export function pickYahooQuote(
  tickerSymbol: string,
  quotesBySymbol: Map<string, YahooQuoteLike>,
): InvestmentMarketQuote | null {
  for (const candidate of yahooTickerCandidates(tickerSymbol)) {
    const quote = quotesBySymbol.get(candidate);
    if (!quote) continue;

    const price = quote.regularMarketPrice;
    if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) {
      continue;
    }

    return {
      currency: nonEmptyString(quote.currency),
      name: nonEmptyString(quote.longName) ?? nonEmptyString(quote.shortName),
      price,
      quoteType: nonEmptyString(quote.quoteType),
      regularMarketTime: toDate(quote.regularMarketTime),
      source: "yahoo",
      sourceSymbol: nonEmptyString(quote.symbol) ?? candidate,
    };
  }

  return null;
}

export type MfapiLatestResponse = {
  data?: { date?: unknown; nav?: unknown }[];
  meta?: { scheme_code?: unknown; scheme_name?: unknown };
};

/** Parses an MFAPI `/mf/{code}/latest` response. */
export function parseMfapiLatest(
  payload: MfapiLatestResponse,
  schemeCode: string,
): InvestmentMarketQuote | null {
  const latest = payload.data?.[0];
  const price =
    typeof latest?.nav === "string" || typeof latest?.nav === "number"
      ? Number(latest.nav)
      : null;

  if (price === null || !Number.isFinite(price) || price <= 0) return null;

  return {
    currency: "INR",
    name: nonEmptyString(payload.meta?.scheme_name),
    price,
    quoteType: "MUTUALFUND",
    regularMarketTime:
      typeof latest?.date === "string" ? parseMfapiDate(latest.date) : null,
    source: "mfapi",
    sourceSymbol:
      typeof payload.meta?.scheme_code === "number" ||
      typeof payload.meta?.scheme_code === "string"
        ? String(payload.meta.scheme_code)
        : schemeCode,
  };
}

/** MFAPI dates are `DD-MM-YYYY`. */
export function parseMfapiDate(value: string) {
  const [day, month, year] = value.split("-").map(Number);
  if (!day || !month || !year) return null;

  return new Date(Date.UTC(year, month - 1, day));
}

/** Plain-JSON form used when quotes pass through a cache. */
export type SerializedMarketQuote = Omit<
  InvestmentMarketQuote,
  "regularMarketTime"
> & { regularMarketTime: string | null };

export function serializeQuote(
  quote: InvestmentMarketQuote,
): SerializedMarketQuote {
  return {
    ...quote,
    regularMarketTime: quote.regularMarketTime?.toISOString() ?? null,
  };
}

export function deserializeQuote(
  quote: SerializedMarketQuote,
): InvestmentMarketQuote {
  return {
    ...quote,
    regularMarketTime: quote.regularMarketTime
      ? new Date(quote.regularMarketTime)
      : null,
  };
}

function nonEmptyString(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function toDate(value: unknown) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === "number") return new Date(value * 1000);
  if (typeof value === "string") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}
