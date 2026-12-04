/**
 * Number, money and date formatting shared by server and client components.
 *
 * Money is stored in minor units (paise). Display values use Indian digit
 * grouping (12,34,567) and compact Indian units (K, L, Cr). Anything shown in
 * compact form also carries the full value so the UI can reveal it on hover.
 */

export type NumberDisplayValue = {
  full: string;
  kind: "number-display";
  value: string;
};

export function numberDisplay(value: string, full: string): NumberDisplayValue {
  return { full, kind: "number-display", value };
}

export function isNumberDisplayValue(
  value: unknown,
): value is NumberDisplayValue {
  return (
    typeof value === "object" &&
    value !== null &&
    "kind" in value &&
    value.kind === "number-display"
  );
}

const RUPEE = "₹";
const CRORE = 10_000_000;
const LAKH = 100_000;
const THOUSAND = 1_000;

/** Full rupee amount with Indian grouping, e.g. `₹12,34,567.50`. */
export function formatInrFull(
  amountMinor: number,
  options?: { sign?: boolean },
) {
  const amount = Math.abs(amountMinor) / 100;
  const hasPaise = Math.round(amount * 100) % 100 !== 0;
  const formatted = amount.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: hasPaise ? 2 : 0,
  });

  return `${signPrefix(amountMinor, options?.sign)}${RUPEE}${formatted}`;
}

/** Compact rupee amount, e.g. `₹4.25L`, `₹1.2Cr`, `₹82.5K`, `₹640`. */
export function formatInrCompact(
  amountMinor: number,
  options?: { sign?: boolean },
) {
  const amount = Math.abs(amountMinor) / 100;
  const prefix = `${signPrefix(amountMinor, options?.sign)}${RUPEE}`;

  if (amount >= CRORE) return `${prefix}${compactNumber(amount / CRORE)}Cr`;
  if (amount >= LAKH) return `${prefix}${compactNumber(amount / LAKH)}L`;
  if (amount >= THOUSAND)
    return `${prefix}${compactNumber(amount / THOUSAND)}K`;

  return `${prefix}${Math.round(amount).toLocaleString("en-IN")}`;
}

/** Compact money with the full amount available for hover/tooltips. */
export function money(
  amountMinor: number,
  options?: { sign?: boolean },
): NumberDisplayValue {
  return numberDisplay(
    formatInrCompact(amountMinor, options),
    formatInrFull(amountMinor, options),
  );
}

/** Ratio (0.1234) as a percentage, e.g. `12.3%`. */
export function formatPercent(
  ratio: number,
  options?: { digits?: number; sign?: boolean },
) {
  const digits = options?.digits ?? 1;
  const formatted = Math.abs(ratio).toLocaleString("en-IN", {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
    style: "percent",
  });

  return `${signPrefix(ratio, options?.sign)}${formatted}`;
}

export function percent(
  ratio: number,
  options?: { digits?: number; sign?: boolean },
): NumberDisplayValue {
  return numberDisplay(
    formatPercent(ratio, options),
    formatPercent(ratio, { ...options, digits: 4 }),
  );
}

/** XIRR as a signed annualised percentage, or `n/a` when not computable. */
export function xirrDisplay(value: number | null): NumberDisplayValue | string {
  if (value === null) return "n/a";

  return numberDisplay(
    formatPercent(value, { digits: 1, sign: true }),
    formatPercent(value, { digits: 4, sign: true }),
  );
}

/** NAV / price with two decimals and Indian grouping. */
export function formatNav(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "n/a";

  return value.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  });
}

/** Units with up to three decimals. */
export function formatUnits(value: number) {
  return value.toLocaleString("en-IN", {
    maximumFractionDigits: 3,
    minimumFractionDigits: 0,
  });
}

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  timeZone: "UTC",
  year: "numeric",
});

const monthFormatter = new Intl.DateTimeFormat("en-IN", {
  month: "short",
  timeZone: "UTC",
});

/** Human date in UTC (transaction dates are stored at UTC midnight). */
export function formatDate(date: Date) {
  return dateFormatter.format(date);
}

export function formatMonth(date: Date) {
  return monthFormatter.format(date);
}

/** `YYYY-MM-DD`, the value format of `<input type="date">`. */
export function toDateInputValue(date: Date) {
  return date.toISOString().slice(0, 10);
}

/** Parses `YYYY-MM-DD` as UTC midnight. Returns null for invalid input. */
export function parseDateInputValue(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) return null;

  const date = new Date(`${value.trim()}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Parses a rupee input string into minor units. */
export function parseMoneyInput(
  value: string,
  options: { allowZero?: boolean } = {},
) {
  const trimmed = value.replaceAll(",", "").trim();
  if (trimmed === "") return null;

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return null;
  if (options.allowZero ? parsed < 0 : parsed <= 0) return null;

  return Math.round(parsed * 100);
}

function compactNumber(value: number) {
  return value.toLocaleString("en-IN", {
    maximumFractionDigits: value >= 100 ? 0 : value >= 10 ? 1 : 2,
    minimumFractionDigits: 0,
  });
}

function signPrefix(value: number, explicit = false) {
  if (value < 0) return "-";
  if (explicit && value > 0) return "+";
  return "";
}
