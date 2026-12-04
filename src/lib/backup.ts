/**
 * JSON backup format (version 1).
 *
 * The `app` field was `"finmaxxing"` before the rename to Corpus. Both values
 * are accepted on import so older backups keep working; new exports use
 * `"corpus"`.
 */
import { z } from "zod";

import { investmentTypes } from "@/lib/investments";

export const BACKUP_APP = "corpus";
export const LEGACY_BACKUP_APPS = ["finmaxxing"] as const;
export const BACKUP_FORMAT_VERSION = 1;

const backupDate = z.iso.datetime();
const nullableBackupDate = backupDate.nullable();
const id = z.number().int().positive();

export const backupSchema = z.object({
  app: z.enum([BACKUP_APP, ...LEGACY_BACKUP_APPS]),
  exportedAt: backupDate,
  formatVersion: z.literal(BACKUP_FORMAT_VERSION),
  data: z.object({
    allocations: z.array(
      z.object({
        createdAt: backupDate,
        goalId: id,
        id,
        investmentId: id,
        percentage: z.number().positive().max(1),
        updatedAt: nullableBackupDate,
      }),
    ),
    assumptions: z
      .object({
        createdAt: backupDate,
        currentYear: z.number().int().positive(),
        expectedReturnRate: z.number().nonnegative(),
        id,
        inflationRate: z.number().nonnegative(),
        updatedAt: nullableBackupDate,
      })
      .nullable(),
    goals: z.array(
      z.object({
        createdAt: backupDate,
        id,
        name: z.string().trim().min(1).max(255),
        targetAmountMinor: z.number().int().positive(),
        targetYear: z.number().int().positive(),
        updatedAt: nullableBackupDate,
      }),
    ),
    investments: z.array(
      z.object({
        category: z.string().max(128).nullable(),
        createdAt: backupDate,
        currentNav: z.number().positive().nullable(),
        id,
        investmentType: z.enum(investmentTypes).default("stock"),
        isActive: z.boolean(),
        isin: z.string().max(32).nullable(),
        monthlySipMinor: z.number().int().nonnegative(),
        name: z.string().trim().min(1).max(255),
        navUpdatedAt: nullableBackupDate,
        tickerSymbol: z.string().trim().min(1).max(64),
        updatedAt: nullableBackupDate,
      }),
    ),
    transactions: z.array(
      z.object({
        amountMinor: z.number().int().positive(),
        createdAt: backupDate,
        id,
        investmentId: id,
        nav: z.number().positive(),
        notes: z.string().max(1024).nullable(),
        transactionDate: backupDate,
        type: z.enum(["buy", "sell"]),
        units: z.number().positive(),
        updatedAt: nullableBackupDate,
      }),
    ),
  }),
});

export type FinanceBackup = z.infer<typeof backupSchema>;

type Timestamps = { createdAt: Date; updatedAt: Date | null };

export type BackupSourceRows = {
  allocations: (Timestamps & {
    goalId: number;
    id: number;
    investmentId: number;
    percentage: number;
  })[];
  assumption:
    | (Timestamps & {
        currentYear: number;
        expectedReturnRate: number;
        id: number;
        inflationRate: number;
      })
    | null;
  goals: (Timestamps & {
    id: number;
    name: string;
    targetAmountMinor: number;
    targetYear: number;
  })[];
  investments: (Timestamps & {
    category: string | null;
    currentNav: number | null;
    id: number;
    investmentType: FinanceBackup["data"]["investments"][number]["investmentType"];
    isActive: boolean;
    isin: string | null;
    monthlySipMinor: number;
    name: string;
    navUpdatedAt: Date | null;
    tickerSymbol: string;
  })[];
  transactions: (Timestamps & {
    amountMinor: number;
    id: number;
    investmentId: number;
    nav: number;
    notes: string | null;
    transactionDate: Date;
    type: "buy" | "sell";
    units: number;
  })[];
};

/** Builds a backup document from database rows (pure). */
export function serializeBackup(
  rows: BackupSourceRows,
  exportedAt: Date = new Date(),
): FinanceBackup {
  const { assumption } = rows;

  return {
    app: BACKUP_APP,
    data: {
      allocations: rows.allocations.map((allocation) => ({
        createdAt: iso(allocation.createdAt),
        goalId: allocation.goalId,
        id: allocation.id,
        investmentId: allocation.investmentId,
        percentage: allocation.percentage,
        updatedAt: nullableIso(allocation.updatedAt),
      })),
      assumptions: assumption
        ? {
            createdAt: iso(assumption.createdAt),
            currentYear: assumption.currentYear,
            expectedReturnRate: assumption.expectedReturnRate,
            id: assumption.id,
            inflationRate: assumption.inflationRate,
            updatedAt: nullableIso(assumption.updatedAt),
          }
        : null,
      goals: rows.goals.map((goal) => ({
        createdAt: iso(goal.createdAt),
        id: goal.id,
        name: goal.name,
        targetAmountMinor: goal.targetAmountMinor,
        targetYear: goal.targetYear,
        updatedAt: nullableIso(goal.updatedAt),
      })),
      investments: rows.investments.map((investment) => ({
        category: investment.category,
        createdAt: iso(investment.createdAt),
        currentNav: investment.currentNav,
        id: investment.id,
        investmentType: investment.investmentType,
        isActive: investment.isActive,
        isin: investment.isin,
        monthlySipMinor: investment.monthlySipMinor,
        name: investment.name,
        navUpdatedAt: nullableIso(investment.navUpdatedAt),
        tickerSymbol: investment.tickerSymbol,
        updatedAt: nullableIso(investment.updatedAt),
      })),
      transactions: rows.transactions.map((transaction) => ({
        amountMinor: transaction.amountMinor,
        createdAt: iso(transaction.createdAt),
        id: transaction.id,
        investmentId: transaction.investmentId,
        nav: transaction.nav,
        notes: transaction.notes,
        transactionDate: iso(transaction.transactionDate),
        type: transaction.type,
        units: transaction.units,
        updatedAt: nullableIso(transaction.updatedAt),
      })),
    },
    exportedAt: exportedAt.toISOString(),
    formatVersion: BACKUP_FORMAT_VERSION,
  };
}

/** Validates an uploaded backup. Throws a ZodError when invalid. */
export function parseBackup(input: unknown): FinanceBackup {
  const backup = backupSchema.parse(input);
  const goalIds = new Set(backup.data.goals.map((goal) => goal.id));
  const investmentIds = new Set(
    backup.data.investments.map((investment) => investment.id),
  );

  for (const allocation of backup.data.allocations) {
    if (
      !goalIds.has(allocation.goalId) ||
      !investmentIds.has(allocation.investmentId)
    ) {
      throw new Error("Backup contains an allocation with missing relations.");
    }
  }

  for (const transaction of backup.data.transactions) {
    if (!investmentIds.has(transaction.investmentId)) {
      throw new Error("Backup contains a transaction with missing relations.");
    }
  }

  return backup;
}

export function backupFilename(exportedAt: string) {
  return `corpus-backup-${exportedAt.slice(0, 10)}.json`;
}

function iso(value: Date) {
  return value.toISOString();
}

function nullableIso(value: Date | null) {
  return value ? value.toISOString() : null;
}
