/**
 * Pure portfolio math: goal projections, SIP requirements, XIRR, holdings and
 * goal progress. No I/O here so it can be unit tested and reused by every page.
 *
 * Money is always in minor units (paise). Rates are ratios (0.06 = 6%).
 */

export type CashFlow = {
  /** Negative for money invested, positive for money received / value. */
  amount: number;
  date: Date;
};

export type AssumptionInput = {
  currentYear: number;
  expectedReturnRate: number;
  inflationRate: number;
};

export type GoalInput = {
  id: number;
  name: string;
  targetAmountMinor: number;
  targetYear: number;
};

export type InvestmentInput = {
  currentNav: number | null;
  id: number;
  isActive: boolean;
  monthlySipMinor: number;
  name: string;
  navUpdatedAt: Date | null;
};

export type AllocationInput = {
  goalId: number;
  investmentId: number;
  percentage: number;
};

export type TransactionInput = {
  amountMinor: number;
  investmentId: number;
  transactionDate: Date;
  type: "buy" | "sell";
  units: number;
};

export type HoldingSummary = {
  averageNav: number | null;
  buyCount: number;
  currentValueMinor: number;
  /** max(0, bought - sold) */
  investedMinor: number;
  netUnits: number;
  sellCount: number;
  totalBoughtMinor: number;
  totalSoldMinor: number;
  xirr: number | null;
};

export type GoalSummary<G extends GoalInput = GoalInput> = G & {
  allocatedSipMinor: number;
  progress: number;
  projectedNeedMinor: number;
  savedMinor: number;
  sipNeededMinor: number;
};

export type PortfolioSummary<
  G extends GoalInput = GoalInput,
  I extends InvestmentInput = InvestmentInput,
> = {
  goals: GoalSummary<G>[];
  holdings: (I & { holding: HoldingSummary })[];
  totals: {
    activeMonthlySipMinor: number;
    currentValueMinor: number;
    gainMinor: number;
    goalTargetMinor: number;
    investedMinor: number;
    mappedSipMinor: number;
    projectedNeedMinor: number;
    savedForGoalsMinor: number;
    unallocatedSipRatio: number;
    xirr: number | null;
  };
};

export const DEFAULT_ASSUMPTION: AssumptionInput = {
  currentYear: new Date().getUTCFullYear(),
  expectedReturnRate: 0.1,
  inflationRate: 0.06,
};

const DAYS_PER_YEAR = 365.2425;
const MS_PER_DAY = 86_400_000;
/** Annualised returns over very short windows are misleading. */
const MIN_XIRR_DAYS = 30;

/** Inflates today's amount to the target year. */
export function projectAmountMinor(
  amountMinor: number,
  targetYear: number,
  currentYear: number,
  inflationRate: number,
) {
  const years = Math.max(0, targetYear - currentYear);
  return Math.round(amountMinor * Math.pow(1 + inflationRate, years));
}

/** Monthly SIP (future value of an annuity) needed to reach a target. */
export function monthlySipNeededMinor(
  targetAmountMinor: number,
  targetYear: number,
  currentYear: number,
  expectedReturnRate: number,
) {
  const months = Math.max(0, (targetYear - currentYear) * 12);
  if (months === 0) return targetAmountMinor;

  const monthlyRate = expectedReturnRate / 12;
  if (monthlyRate === 0) return Math.round(targetAmountMinor / months);

  return Math.round(
    (targetAmountMinor * monthlyRate) / (Math.pow(1 + monthlyRate, months) - 1),
  );
}

/**
 * Annualised internal rate of return for irregular cash flows, solved with
 * bracketed bisection. Returns null when there is no sign change, the window
 * is shorter than 30 days, or the result is not meaningful.
 */
export function calculateXirr(cashFlows: CashFlow[]) {
  const flows = cashFlows
    .filter((flow) => flow.amount !== 0 && Number.isFinite(flow.amount))
    .map((flow) => ({ amount: flow.amount, date: startOfUtcDay(flow.date) }))
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  const firstDate = flows[0]?.date;
  const lastDate = flows.at(-1)?.date;
  const hasInflow = flows.some((flow) => flow.amount > 0);
  const hasOutflow = flows.some((flow) => flow.amount < 0);

  if (!firstDate || !lastDate || !hasInflow || !hasOutflow) return null;
  if (daySpan(firstDate, lastDate) < MIN_XIRR_DAYS) return null;

  const years = flows.map(
    (flow) => daySpan(firstDate, flow.date) / DAYS_PER_YEAR,
  );
  const npvAt = (rate: number) =>
    flows.reduce(
      (sum, flow, index) =>
        sum + flow.amount / Math.pow(1 + rate, years[index]!),
      0,
    );

  let low = -0.9999;
  let high = 1;
  let lowValue = npvAt(low);
  let highValue = npvAt(high);

  for (let index = 0; index < 100 && lowValue * highValue > 0; index += 1) {
    high *= 2;
    highValue = npvAt(high);
  }

  if (!Number.isFinite(lowValue) || !Number.isFinite(highValue)) return null;
  if (lowValue * highValue > 0) return null;

  for (let index = 0; index < 200; index += 1) {
    const mid = (low + high) / 2;
    const midValue = npvAt(mid);

    if (!Number.isFinite(midValue)) return null;
    if (Math.abs(midValue) < 0.01 || high - low < 1e-10) return mid;

    if (lowValue * midValue <= 0) {
      high = mid;
    } else {
      low = mid;
      lowValue = midValue;
    }
  }

  const result = (low + high) / 2;
  return Number.isFinite(result) && Math.abs(result) <= 10 ? result : null;
}

/** The valuation date can never be earlier than the last transaction. */
export function getValuationDate(
  valuationDate: Date,
  transactionDates: Date[],
) {
  let latest: Date | null = null;
  for (const date of transactionDates) {
    if (!latest || date > latest) latest = date;
  }

  return !latest || valuationDate >= latest ? valuationDate : latest;
}

/** Units, invested amount, current value and XIRR for one investment. */
export function summarizeHolding(
  investment: Pick<InvestmentInput, "currentNav" | "navUpdatedAt">,
  transactions: TransactionInput[],
  now: Date = new Date(),
): HoldingSummary {
  let netUnits = 0;
  let totalBoughtMinor = 0;
  let totalBoughtUnits = 0;
  let totalSoldMinor = 0;
  let buyCount = 0;
  let sellCount = 0;

  for (const transaction of transactions) {
    if (transaction.type === "buy") {
      netUnits += transaction.units;
      totalBoughtMinor += transaction.amountMinor;
      totalBoughtUnits += transaction.units;
      buyCount += 1;
    } else {
      netUnits -= transaction.units;
      totalSoldMinor += transaction.amountMinor;
      sellCount += 1;
    }
  }

  const investedMinor = Math.max(0, totalBoughtMinor - totalSoldMinor);
  const currentValueMinor =
    investment.currentNav && netUnits > 1e-9
      ? Math.round(netUnits * investment.currentNav * 100)
      : investedMinor;
  const valuationDate = getValuationDate(
    investment.navUpdatedAt ?? now,
    transactions.map((transaction) => transaction.transactionDate),
  );

  return {
    averageNav:
      totalBoughtUnits > 0 ? totalBoughtMinor / 100 / totalBoughtUnits : null,
    buyCount,
    currentValueMinor,
    investedMinor,
    netUnits,
    sellCount,
    totalBoughtMinor,
    totalSoldMinor,
    xirr: calculateXirr(
      holdingCashFlows(transactions, currentValueMinor, valuationDate),
    ),
  };
}

/**
 * Computes holdings, goal progress and portfolio totals in one pass over the
 * user's records (transactions are grouped once instead of filtered per
 * investment).
 */
export function buildPortfolio<
  G extends GoalInput,
  I extends InvestmentInput,
>(input: {
  allocations: AllocationInput[];
  assumption: AssumptionInput;
  goals: G[];
  investments: I[];
  now?: Date;
  transactions: TransactionInput[];
}): PortfolioSummary<G, I> {
  const now = input.now ?? new Date();
  const transactionsByInvestment = groupBy(
    input.transactions,
    (transaction) => transaction.investmentId,
  );

  const portfolioFlows: CashFlow[] = [];
  const holdings = input.investments.map((investment) => {
    const transactions = transactionsByInvestment.get(investment.id) ?? [];
    const holding = summarizeHolding(investment, transactions, now);

    portfolioFlows.push(
      ...holdingCashFlows(
        transactions,
        holding.currentValueMinor,
        getValuationDate(
          investment.navUpdatedAt ?? now,
          transactions.map((transaction) => transaction.transactionDate),
        ),
      ),
    );

    return { ...investment, holding };
  });
  const holdingById = new Map(holdings.map((item) => [item.id, item]));

  const savedByGoal = new Map<number, number>();
  const sipByGoal = new Map<number, number>();
  const allocatedRatioByInvestment = new Map<number, number>();

  for (const allocation of input.allocations) {
    const investment = holdingById.get(allocation.investmentId);
    if (!investment) continue;

    addTo(
      savedByGoal,
      allocation.goalId,
      Math.round(investment.holding.currentValueMinor * allocation.percentage),
    );
    if (investment.isActive) {
      addTo(
        sipByGoal,
        allocation.goalId,
        investment.monthlySipMinor * allocation.percentage,
      );
    }
    addTo(
      allocatedRatioByInvestment,
      allocation.investmentId,
      allocation.percentage,
    );
  }

  const { assumption } = input;
  const goals = input.goals.map((goal) => {
    const projectedNeedMinor = projectAmountMinor(
      goal.targetAmountMinor,
      goal.targetYear,
      assumption.currentYear,
      assumption.inflationRate,
    );
    const savedMinor = savedByGoal.get(goal.id) ?? 0;

    return {
      ...goal,
      allocatedSipMinor: Math.round(sipByGoal.get(goal.id) ?? 0),
      progress:
        projectedNeedMinor > 0
          ? Math.min(savedMinor / projectedNeedMinor, 1)
          : 0,
      projectedNeedMinor,
      savedMinor,
      sipNeededMinor: monthlySipNeededMinor(
        projectedNeedMinor,
        goal.targetYear,
        assumption.currentYear,
        assumption.expectedReturnRate,
      ),
    };
  });

  const activeMonthlySipMinor = sum(
    holdings
      .filter((item) => item.isActive)
      .map((item) => item.monthlySipMinor),
  );
  const mappedSipMinor = Math.round(
    sum(
      holdings
        .filter((item) => item.isActive)
        .map(
          (item) =>
            item.monthlySipMinor *
            Math.min(allocatedRatioByInvestment.get(item.id) ?? 0, 1),
        ),
    ),
  );
  const investedMinor = sum(holdings.map((item) => item.holding.investedMinor));
  const currentValueMinor = sum(
    holdings.map((item) => item.holding.currentValueMinor),
  );

  return {
    goals,
    holdings,
    totals: {
      activeMonthlySipMinor,
      currentValueMinor,
      gainMinor: currentValueMinor - investedMinor,
      goalTargetMinor: sum(goals.map((goal) => goal.targetAmountMinor)),
      investedMinor,
      mappedSipMinor,
      projectedNeedMinor: sum(goals.map((goal) => goal.projectedNeedMinor)),
      savedForGoalsMinor: sum(goals.map((goal) => goal.savedMinor)),
      unallocatedSipRatio:
        activeMonthlySipMinor > 0
          ? Math.max(0, 1 - mappedSipMinor / activeMonthlySipMinor)
          : 0,
      xirr: calculateXirr(portfolioFlows),
    },
  };
}

/** Buy totals per calendar month (UTC) for the last `months` months. */
export function monthlyBuyTotals(
  transactions: Pick<
    TransactionInput,
    "amountMinor" | "transactionDate" | "type"
  >[],
  months: number,
  now: Date = new Date(),
) {
  const buckets = Array.from({ length: months }, (_, index) => {
    const start = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth() - (months - 1) + index,
        1,
      ),
    );
    return { amountMinor: 0, start };
  });
  const byKey = new Map(
    buckets.map((bucket) => [monthKey(bucket.start), bucket]),
  );

  for (const transaction of transactions) {
    if (transaction.type !== "buy") continue;
    const bucket = byKey.get(monthKey(transaction.transactionDate));
    if (bucket) bucket.amountMinor += transaction.amountMinor;
  }

  return buckets;
}

export function isSameUtcMonth(a: Date, b: Date) {
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth()
  );
}

function holdingCashFlows(
  transactions: TransactionInput[],
  currentValueMinor: number,
  valuationDate: Date,
): CashFlow[] {
  const flows: CashFlow[] = transactions.map((transaction) => ({
    amount:
      transaction.type === "buy"
        ? -transaction.amountMinor
        : transaction.amountMinor,
    date: transaction.transactionDate,
  }));

  if (currentValueMinor > 0 && transactions.length > 0) {
    flows.push({ amount: currentValueMinor, date: valuationDate });
  }

  return flows;
}

function startOfUtcDay(date: Date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

function daySpan(start: Date, end: Date) {
  return Math.round((end.getTime() - start.getTime()) / MS_PER_DAY);
}

function monthKey(date: Date) {
  return `${date.getUTCFullYear()}-${date.getUTCMonth()}`;
}

function groupBy<T, K>(items: T[], key: (item: T) => K) {
  const groups = new Map<K, T[]>();
  for (const item of items) {
    const groupKey = key(item);
    const group = groups.get(groupKey);
    if (group) group.push(item);
    else groups.set(groupKey, [item]);
  }
  return groups;
}

function addTo<K>(map: Map<K, number>, key: K, value: number) {
  map.set(key, (map.get(key) ?? 0) + value);
}

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}
