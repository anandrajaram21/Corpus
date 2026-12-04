import "server-only";

import { asc, desc, eq } from "drizzle-orm";
import { cache } from "react";

import {
  buildPortfolio,
  DEFAULT_ASSUMPTION,
  type AssumptionInput,
} from "@/lib/portfolio";
import type { InvestmentMarketQuote } from "@/lib/quote-sources";
import { db } from "@/server/db";
import {
  allocations,
  goals,
  investments,
  portfolioAssumptions,
  transactions,
} from "@/server/db/schema";
import { getInvestmentMarketQuotes } from "@/server/investment-market-quotes";

/*
 * Per-request loaders. Each is wrapped in React `cache` so a page, its
 * layout and nested components share one query per request. Queries run in
 * parallel; quotes only wait for the investments query (not the others).
 */

export const loadAssumption = cache(
  async (userId: string): Promise<AssumptionInput & { saved: boolean }> => {
    const [row] = await db
      .select({
        currentYear: portfolioAssumptions.currentYear,
        expectedReturnRate: portfolioAssumptions.expectedReturnRate,
        inflationRate: portfolioAssumptions.inflationRate,
      })
      .from(portfolioAssumptions)
      .where(eq(portfolioAssumptions.userId, userId))
      .limit(1);

    return row
      ? { ...row, saved: true }
      : {
          ...DEFAULT_ASSUMPTION,
          currentYear: new Date().getUTCFullYear(),
          saved: false,
        };
  },
);

export const loadGoals = cache((userId: string) =>
  db
    .select({
      id: goals.id,
      name: goals.name,
      targetAmountMinor: goals.targetAmountMinor,
      targetYear: goals.targetYear,
    })
    .from(goals)
    .where(eq(goals.userId, userId))
    .orderBy(asc(goals.targetYear), asc(goals.name)),
);

export const loadInvestments = cache((userId: string) =>
  db
    .select({
      currentNav: investments.currentNav,
      id: investments.id,
      investmentType: investments.investmentType,
      isActive: investments.isActive,
      monthlySipMinor: investments.monthlySipMinor,
      name: investments.name,
      navUpdatedAt: investments.navUpdatedAt,
      tickerSymbol: investments.tickerSymbol,
    })
    .from(investments)
    .where(eq(investments.userId, userId))
    .orderBy(asc(investments.name)),
);

export const loadAllocations = cache((userId: string) =>
  db
    .select({
      goalId: allocations.goalId,
      id: allocations.id,
      investmentId: allocations.investmentId,
      percentage: allocations.percentage,
    })
    .from(allocations)
    .where(eq(allocations.userId, userId)),
);

export const loadTransactions = cache((userId: string) =>
  db
    .select({
      amountMinor: transactions.amountMinor,
      id: transactions.id,
      investmentId: transactions.investmentId,
      nav: transactions.nav,
      notes: transactions.notes,
      transactionDate: transactions.transactionDate,
      type: transactions.type,
      units: transactions.units,
    })
    .from(transactions)
    .where(eq(transactions.userId, userId))
    .orderBy(desc(transactions.transactionDate), desc(transactions.id)),
);

export const loadMarketQuotes = cache(async (userId: string) =>
  getInvestmentMarketQuotes(await loadInvestments(userId)),
);

/** Investments with live quotes applied (falls back to the saved NAV). */
export const loadPricedInvestments = cache(async (userId: string) => {
  const [rows, quotes] = await Promise.all([
    loadInvestments(userId),
    loadMarketQuotes(userId),
  ]);

  return rows.map((investment) => {
    const marketQuote: InvestmentMarketQuote | null =
      quotes.get(investment.tickerSymbol.trim()) ?? null;

    return {
      ...investment,
      currentNav: marketQuote?.price ?? investment.currentNav,
      marketQuote,
      navUpdatedAt:
        marketQuote?.regularMarketTime ?? investment.navUpdatedAt ?? null,
    };
  });
});

export type PricedInvestment = Awaited<
  ReturnType<typeof loadPricedInvestments>
>[number];

/** Everything the dashboard and workspace pages need, computed once. */
export const loadPortfolio = cache(async (userId: string) => {
  const [assumption, goalRows, pricedInvestments, allocationRows, txRows] =
    await Promise.all([
      loadAssumption(userId),
      loadGoals(userId),
      loadPricedInvestments(userId),
      loadAllocations(userId),
      loadTransactions(userId),
    ]);

  const portfolio = buildPortfolio({
    allocations: allocationRows,
    assumption,
    goals: goalRows,
    investments: pricedInvestments,
    transactions: txRows,
  });

  return {
    ...portfolio,
    allocations: allocationRows,
    assumption,
    transactions: txRows,
  };
});

/**
 * Option lists for forms. `withPrices` pre-fills NAVs from live quotes (used
 * by the transaction form); pages that do not need prices skip the quote
 * lookup entirely.
 */
export const loadFormOptions = cache(
  async (userId: string, withPrices: boolean) => {
    const [investmentRows, goalRows, quotes] = await Promise.all([
      loadInvestments(userId),
      loadGoals(userId),
      withPrices
        ? loadMarketQuotes(userId)
        : Promise.resolve(new Map<string, InvestmentMarketQuote>()),
    ]);

    return {
      goals: goalRows.map((goal) => ({
        label: goal.name,
        value: String(goal.id),
      })),
      investments: investmentRows.map((investment) => ({
        currentNav:
          quotes.get(investment.tickerSymbol.trim())?.price ??
          investment.currentNav,
        label: investment.name,
        value: String(investment.id),
      })),
    };
  },
);

export type FormOptions = Awaited<ReturnType<typeof loadFormOptions>>;
