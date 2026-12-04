import { describe, expect, it } from "vitest";

import {
  deserializeQuote,
  parseMfapiDate,
  parseMfapiLatest,
  pickYahooQuote,
  quoteSourceFor,
  serializeQuote,
  splitQuoteRequests,
  yahooTickerCandidates,
  type YahooQuoteLike,
} from "./quote-sources";

describe("quote source selection", () => {
  it("routes mutual funds to MFAPI and everything else to Yahoo", () => {
    expect(quoteSourceFor("mutual_fund")).toBe("mfapi");
    expect(quoteSourceFor("stock")).toBe("yahoo");
  });

  it("splits, trims and de-duplicates identifiers", () => {
    expect(
      splitQuoteRequests([
        { investmentType: "mutual_fund", tickerSymbol: " 120716 " },
        { investmentType: "mutual_fund", tickerSymbol: "120716" },
        { investmentType: "stock", tickerSymbol: "NIFTYBEES" },
        { investmentType: "stock", tickerSymbol: "   " },
      ]),
    ).toEqual({ mfapiSchemeCodes: ["120716"], yahooTickers: ["NIFTYBEES"] });
  });
});

describe("yahooTickerCandidates", () => {
  it("tries NSE and BSE suffixes for bare symbols", () => {
    expect(yahooTickerCandidates(" niftybees ")).toEqual([
      "NIFTYBEES",
      "NIFTYBEES.NS",
      "NIFTYBEES.BO",
    ]);
  });

  it("keeps explicit exchanges and indices as-is", () => {
    expect(yahooTickerCandidates("INFY.NS")).toEqual(["INFY.NS"]);
    expect(yahooTickerCandidates("^NSEI")).toEqual(["^NSEI"]);
    expect(yahooTickerCandidates("")).toEqual([]);
  });
});

describe("pickYahooQuote", () => {
  const quotes = new Map<string, YahooQuoteLike>([
    ["GOLDBEES", { regularMarketPrice: 0, symbol: "GOLDBEES" }],
    [
      "GOLDBEES.NS",
      {
        currency: "INR",
        longName: "Nippon India ETF Gold BeES",
        quoteType: "ETF",
        regularMarketPrice: 82.1,
        regularMarketTime: new Date("2026-12-03T10:00:00Z"),
        symbol: "GOLDBEES.NS",
      },
    ],
  ]);

  it("skips candidates without a usable price", () => {
    expect(pickYahooQuote("GOLDBEES", quotes)).toEqual({
      currency: "INR",
      name: "Nippon India ETF Gold BeES",
      price: 82.1,
      quoteType: "ETF",
      regularMarketTime: new Date("2026-12-03T10:00:00Z"),
      source: "yahoo",
      sourceSymbol: "GOLDBEES.NS",
    });
  });

  it("returns null when nothing matches", () => {
    expect(pickYahooQuote("UNKNOWN", quotes)).toBeNull();
  });
});

describe("MFAPI parsing", () => {
  it("parses the latest NAV payload", () => {
    const quote = parseMfapiLatest(
      {
        data: [{ date: "02-12-2026", nav: "180.84620" }],
        meta: {
          scheme_code: 120716,
          scheme_name: "UTI Nifty 50 Index Fund - Direct Plan - Growth",
        },
      },
      "120716",
    );
    expect(quote).toEqual({
      currency: "INR",
      name: "UTI Nifty 50 Index Fund - Direct Plan - Growth",
      price: 180.8462,
      quoteType: "MUTUALFUND",
      regularMarketTime: new Date(Date.UTC(2026, 11, 2)),
      source: "mfapi",
      sourceSymbol: "120716",
    });
  });

  it("rejects missing or invalid NAVs", () => {
    expect(parseMfapiLatest({}, "1")).toBeNull();
    expect(parseMfapiLatest({ data: [{ nav: "N.A." }] }, "1")).toBeNull();
    expect(parseMfapiLatest({ data: [{ nav: "0" }] }, "1")).toBeNull();
  });

  it("parses DD-MM-YYYY dates", () => {
    expect(parseMfapiDate("31-01-2026")).toEqual(
      new Date(Date.UTC(2026, 0, 31)),
    );
    expect(parseMfapiDate("garbage")).toBeNull();
  });
});

describe("quote cache serialization", () => {
  it("round-trips dates through JSON", () => {
    const quote = parseMfapiLatest(
      { data: [{ date: "02-12-2026", nav: "96.5" }] },
      "122639",
    );
    expect(quote).not.toBeNull();
    const roundTripped = deserializeQuote(
      JSON.parse(JSON.stringify(serializeQuote(quote!))) as ReturnType<
        typeof serializeQuote
      >,
    );
    expect(roundTripped).toEqual(quote);
  });
});
