export type FormProps<Values> = {
  id?: number;
  initial?: Values;
  onDone: () => void;
};

export type GoalValues = {
  name: string;
  targetAmountMinor: number;
  targetYear: number;
};

export type InvestmentValues = {
  investmentType: "mutual_fund" | "stock";
  monthlySipMinor: number;
  name: string;
  tickerSymbol: string;
};

export type TransactionValues = {
  amountMinor: number;
  investmentId: number;
  nav: number;
  notes: string | null;
  /** YYYY-MM-DD */
  transactionDate: string;
  type: "buy" | "sell";
  units: number;
};

export type AllocationValues = {
  goalId: number;
  investmentId: number;
  /** 0..1 */
  percentage: number;
};
