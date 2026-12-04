import { describe, expect, it } from "vitest";

import {
  formatDate,
  formatInrCompact,
  formatInrFull,
  formatNav,
  formatPercent,
  formatUnits,
  money,
  parseDateInputValue,
  parseMoneyInput,
  toDateInputValue,
  xirrDisplay,
} from "./format";

describe("formatInrFull", () => {
  it("uses Indian digit grouping", () => {
    expect(formatInrFull(1_23_45_678_00)).toBe("₹1,23,45,678");
    expect(formatInrFull(12_34_567_00)).toBe("₹12,34,567");
    expect(formatInrFull(999_00)).toBe("₹999");
  });

  it("shows paise only when present", () => {
    expect(formatInrFull(1_234_50)).toBe("₹1,234.50");
    expect(formatInrFull(1_234_05)).toBe("₹1,234.05");
    expect(formatInrFull(1_234_00)).toBe("₹1,234");
  });

  it("handles signs", () => {
    expect(formatInrFull(-5_000_00)).toBe("-₹5,000");
    expect(formatInrFull(5_000_00, { sign: true })).toBe("+₹5,000");
    expect(formatInrFull(0, { sign: true })).toBe("₹0");
  });
});

describe("formatInrCompact", () => {
  it("uses K, L and Cr units", () => {
    expect(formatInrCompact(640_00)).toBe("₹640");
    expect(formatInrCompact(82_500_00)).toBe("₹82.5K");
    expect(formatInrCompact(4_25_000_00)).toBe("₹4.25L");
    expect(formatInrCompact(42_50_000_00)).toBe("₹42.5L");
    expect(formatInrCompact(1_20_00_000_00)).toBe("₹1.2Cr");
    expect(formatInrCompact(125_00_00_000_00)).toBe("₹125Cr");
  });

  it("keeps the sign", () => {
    expect(formatInrCompact(-2_50_000_00)).toBe("-₹2.5L");
    expect(formatInrCompact(2_50_000_00, { sign: true })).toBe("+₹2.5L");
  });
});

describe("money", () => {
  it("pairs the compact value with the full value", () => {
    expect(money(4_21_350_50)).toEqual({
      full: "₹4,21,350.50",
      kind: "number-display",
      value: "₹4.21L",
    });
  });
});

describe("percent and XIRR", () => {
  it("formats ratios as percentages", () => {
    expect(formatPercent(0.1234)).toBe("12.3%");
    expect(formatPercent(0.06, { digits: 0 })).toBe("6%");
    expect(formatPercent(-0.05, { sign: true })).toBe("-5%");
    expect(formatPercent(0.05, { sign: true })).toBe("+5%");
  });

  it("shows n/a when XIRR is not computable", () => {
    expect(xirrDisplay(null)).toBe("n/a");
    expect(xirrDisplay(0.1342)).toEqual({
      full: "+13.42%",
      kind: "number-display",
      value: "+13.4%",
    });
  });
});

describe("NAV and units", () => {
  it("formats NAV with two decimals and grouping", () => {
    expect(formatNav(1234.5)).toBe("1,234.50");
    expect(formatNav(null)).toBe("n/a");
  });

  it("formats units with up to three decimals", () => {
    expect(formatUnits(1234.56789)).toBe("1,234.568");
    expect(formatUnits(10)).toBe("10");
  });
});

describe("dates", () => {
  it("formats in UTC so stored midnight dates never shift a day", () => {
    expect(formatDate(new Date("2026-03-05T00:00:00.000Z"))).toBe(
      "05 Mar 2026",
    );
  });

  it("round-trips date input values", () => {
    const date = parseDateInputValue("2026-05-01");
    expect(date?.toISOString()).toBe("2026-05-01T00:00:00.000Z");
    expect(date && toDateInputValue(date)).toBe("2026-05-01");
    expect(parseDateInputValue("01/05/2026")).toBeNull();
    expect(parseDateInputValue("")).toBeNull();
  });
});

describe("parseMoneyInput", () => {
  it("parses rupees into paise", () => {
    expect(parseMoneyInput("25000")).toBe(25_000_00);
    expect(parseMoneyInput("1,25,000.5")).toBe(1_25_000_50);
    expect(parseMoneyInput("0.015")).toBe(2);
  });

  it("rejects empty, invalid and non-positive values", () => {
    expect(parseMoneyInput("")).toBeNull();
    expect(parseMoneyInput("abc")).toBeNull();
    expect(parseMoneyInput("0")).toBeNull();
    expect(parseMoneyInput("-5")).toBeNull();
    expect(parseMoneyInput("0", { allowZero: true })).toBe(0);
  });
});
