import "server-only";

import {
  splitQuoteRequests,
  type InvestmentMarketQuote,
  type QuoteRequest,
} from "@/lib/quote-sources";
import { getMfapiInvestmentMarketQuotes } from "@/server/mfapi";
import { getYahooInvestmentMarketQuotes } from "@/server/yahoo-finance";

export type { InvestmentMarketQuote };

/** Live quotes keyed by trimmed ticker / scheme code. Never throws. */
export async function getInvestmentMarketQuotes(
  investments: QuoteRequest[],
): Promise<Map<string, InvestmentMarketQuote>> {
  const { mfapiSchemeCodes, yahooTickers } = splitQuoteRequests(investments);

  const [stockQuotes, mutualFundQuotes] = await Promise.all([
    getYahooInvestmentMarketQuotes(yahooTickers).catch(
      () => new Map<string, InvestmentMarketQuote>(),
    ),
    getMfapiInvestmentMarketQuotes(mfapiSchemeCodes),
  ]);

  return new Map([...stockQuotes, ...mutualFundQuotes]);
}
