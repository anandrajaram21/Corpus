import { describe, expect, it } from "vitest";

import {
  buildPortfolio,
  calculateXirr,
  getValuationDate,
  isSameUtcMonth,
  monthlyBuyTotals,
  monthlySipNeededMinor,
  projectAmountMinor,
  summarizeHolding,
  type TransactionInput,
} from "./portfolio";

const d = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

describe("goal projections", () => {
  it("inflates today's amount to the target year", () => {
    expect(projectAmountMinor(100_000_00, 2036, 2026, 0.06)).toBe(
      Math.round(100_000_00 * 1.06 ** 10),
    );
  });

  it("does not deflate past target years", () => {
    expect(projectAmountMinor(100_000_00, 2020, 2026, 0.06)).toBe(100_000_00);
  });

  it("computes the monthly SIP for a future value", () => {
    // FV of an annuity: 10L in 10 years at 12%/yr (1%/month).
    const sip = monthlySipNeededMinor(10_00_000_00, 2036, 2026, 0.12);
    expect(sip / 100).toBeCloseTo((1_000_000 * 0.01) / (1.01 ** 120 - 1), 0);
  });

  it("handles zero return and zero time", () => {
    expect(monthlySipNeededMinor(120_000_00, 2027, 2026, 0)).toBe(10_000_00);
    expect(monthlySipNeededMinor(5_000_00, 2026, 2026, 0.1)).toBe(5_000_00);
  });
});

describe("calculateXirr", () => {
  it("returns the annual rate for a simple one-year investment", () => {
    // 2020 is a leap year: 366 days, so the rate is slightly under 10%.
    const xirr = calculateXirr([
      { amount: -1000, date: d("2020-01-01") },
      { amount: 1100, date: d("2021-01-01") },
    ]);
    expect(xirr).toBeCloseTo(1.1 ** (365.2425 / 366) - 1, 4);
  });

  it("matches the classic spreadsheet example", () => {
    const xirr = calculateXirr([
      { amount: -10000, date: d("2008-01-01") },
      { amount: 2750, date: d("2008-03-01") },
      { amount: 4250, date: d("2008-10-30") },
      { amount: 3250, date: d("2009-02-15") },
      { amount: 2750, date: d("2009-04-01") },
    ]);
    expect(xirr).toBeCloseTo(0.3734, 2);
  });

  it("handles losses", () => {
    const xirr = calculateXirr([
      { amount: -1000, date: d("2021-01-01") },
      { amount: 800, date: d("2022-01-01") },
    ]);
    expect(xirr).toBeCloseTo(-0.2, 2);
  });

  it("returns null without a sign change or for short windows", () => {
    expect(calculateXirr([])).toBeNull();
    expect(
      calculateXirr([
        { amount: -1000, date: d("2021-01-01") },
        { amount: -500, date: d("2022-01-01") },
      ]),
    ).toBeNull();
    expect(
      calculateXirr([
        { amount: -1000, date: d("2021-01-01") },
        { amount: 1010, date: d("2021-01-15") },
      ]),
    ).toBeNull();
  });
});

describe("getValuationDate", () => {
  it("never values before the last transaction", () => {
    expect(
      getValuationDate(d("2024-01-01"), [d("2023-06-01"), d("2024-03-01")]),
    ).toEqual(d("2024-03-01"));
    expect(getValuationDate(d("2024-05-01"), [d("2024-03-01")])).toEqual(
      d("2024-05-01"),
    );
  });
});

const tx = (
  investmentId: number,
  type: "buy" | "sell",
  amountMinor: number,
  units: number,
  date: string,
): TransactionInput => ({
  amountMinor,
  investmentId,
  transactionDate: d(date),
  type,
  units,
});

describe("summarizeHolding", () => {
  it("computes units, invested amount, value and average NAV", () => {
    const holding = summarizeHolding(
      { currentNav: 120, navUpdatedAt: d("2025-01-01") },
      [
        tx(1, "buy", 10_000_00, 100, "2024-01-01"),
        tx(1, "buy", 10_000_00, 50, "2024-06-01"),
        tx(1, "sell", 6_000_00, 30, "2024-09-01"),
      ],
    );

    expect(holding.netUnits).toBe(120);
    expect(holding.investedMinor).toBe(14_000_00);
    expect(holding.currentValueMinor).toBe(14_400_00);
    expect(holding.averageNav).toBeCloseTo(20_000 / 150, 6);
    expect(holding.buyCount).toBe(2);
    expect(holding.sellCount).toBe(1);
    expect(holding.xirr).not.toBeNull();
  });

  it("falls back to the invested amount when there is no NAV", () => {
    const holding = summarizeHolding({ currentNav: null, navUpdatedAt: null }, [
      tx(1, "buy", 5_000_00, 10, "2024-01-01"),
    ]);
    expect(holding.currentValueMinor).toBe(5_000_00);
  });
});

describe("buildPortfolio", () => {
  const portfolio = buildPortfolio({
    allocations: [
      { goalId: 1, investmentId: 10, percentage: 0.6 },
      { goalId: 2, investmentId: 10, percentage: 0.4 },
      { goalId: 2, investmentId: 20, percentage: 1 },
    ],
    assumption: {
      currentYear: 2026,
      expectedReturnRate: 0.1,
      inflationRate: 0,
    },
    goals: [
      {
        id: 1,
        name: "Retirement",
        targetAmountMinor: 100_000_00,
        targetYear: 2040,
      },
      { id: 2, name: "Car", targetAmountMinor: 10_000_00, targetYear: 2028 },
    ],
    investments: [
      {
        currentNav: 200,
        id: 10,
        isActive: true,
        monthlySipMinor: 10_000_00,
        name: "Index fund",
        navUpdatedAt: d("2026-01-01"),
      },
      {
        currentNav: 50,
        id: 20,
        isActive: false,
        monthlySipMinor: 5_000_00,
        name: "Old fund",
        navUpdatedAt: d("2026-01-01"),
      },
      {
        currentNav: 10,
        id: 30,
        isActive: true,
        monthlySipMinor: 2_000_00,
        name: "Unallocated",
        navUpdatedAt: d("2026-01-01"),
      },
    ],
    now: d("2026-01-01"),
    transactions: [
      tx(10, "buy", 10_000_00, 100, "2025-01-01"),
      tx(20, "buy", 4_000_00, 100, "2025-01-01"),
    ],
  });

  it("values holdings and totals", () => {
    expect(portfolio.totals.currentValueMinor).toBe(20_000_00 + 5_000_00);
    expect(portfolio.totals.investedMinor).toBe(14_000_00);
    expect(portfolio.totals.gainMinor).toBe(11_000_00);
    expect(portfolio.totals.xirr).not.toBeNull();
  });

  it("splits current value across goals by allocation", () => {
    const [retirement, car] = portfolio.goals;
    expect(retirement?.savedMinor).toBe(12_000_00);
    expect(car?.savedMinor).toBe(8_000_00 + 5_000_00);
    expect(car?.progress).toBe(1);
    expect(retirement?.progress).toBeCloseTo(0.12, 6);
  });

  it("only counts active SIPs", () => {
    expect(portfolio.totals.activeMonthlySipMinor).toBe(12_000_00);
    expect(portfolio.totals.mappedSipMinor).toBe(10_000_00);
    expect(portfolio.totals.unallocatedSipRatio).toBeCloseTo(2 / 12, 6);
    expect(portfolio.goals[1]?.allocatedSipMinor).toBe(4_000_00);
  });
});

describe("monthlyBuyTotals", () => {
  it("buckets buys by UTC month and ignores sells and old months", () => {
    const now = d("2026-03-15");
    const months = monthlyBuyTotals(
      [
        tx(1, "buy", 1_000_00, 1, "2026-03-01"),
        tx(1, "buy", 500_00, 1, "2026-03-31"),
        tx(1, "sell", 9_999_00, 1, "2026-03-02"),
        tx(1, "buy", 2_000_00, 1, "2026-01-10"),
        tx(1, "buy", 7_000_00, 1, "2025-12-31"),
      ],
      3,
      now,
    );
    expect(
      months.map((month) => month.start.toISOString().slice(0, 7)),
    ).toEqual(["2026-01", "2026-02", "2026-03"]);
    expect(months.map((month) => month.amountMinor)).toEqual([
      2_000_00, 0, 1_500_00,
    ]);
    expect(isSameUtcMonth(d("2026-03-31"), now)).toBe(true);
  });
});
