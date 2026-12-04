import { asc, desc, eq } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";

import { parseBackup, serializeBackup, type FinanceBackup } from "@/lib/backup";
import * as schema from "@/server/db/schema";

const { allocations, goals, investments, portfolioAssumptions, transactions } =
  schema;

type Database = LibSQLDatabase<typeof schema>;

/** Rows per multi-row INSERT; keeps statements well under SQLite limits. */
const INSERT_CHUNK_SIZE = 100;

export async function exportFinanceBackup(
  database: Database,
  userId: string,
  exportedAt: Date = new Date(),
): Promise<FinanceBackup> {
  const [assumptionRows, goalRows, investmentRows, allocationRows, txRows] =
    await Promise.all([
      database
        .select()
        .from(portfolioAssumptions)
        .where(eq(portfolioAssumptions.userId, userId))
        .limit(1),
      database
        .select()
        .from(goals)
        .where(eq(goals.userId, userId))
        .orderBy(asc(goals.id)),
      database
        .select()
        .from(investments)
        .where(eq(investments.userId, userId))
        .orderBy(asc(investments.id)),
      database
        .select()
        .from(allocations)
        .where(eq(allocations.userId, userId))
        .orderBy(asc(allocations.id)),
      database
        .select()
        .from(transactions)
        .where(eq(transactions.userId, userId))
        .orderBy(desc(transactions.transactionDate), desc(transactions.id)),
    ]);

  return serializeBackup(
    {
      allocations: allocationRows,
      assumption: assumptionRows[0] ?? null,
      goals: goalRows,
      investments: investmentRows,
      transactions: txRows,
    },
    exportedAt,
  );
}

/**
 * Replaces all finance data for `userId` with the backup contents inside a
 * single transaction. Ids are remapped because rows get new primary keys.
 */
export async function importFinanceBackup(
  database: Database,
  userId: string,
  input: unknown,
) {
  const backup = parseBackup(input);

  await database.transaction(async (tx) => {
    await tx.delete(transactions).where(eq(transactions.userId, userId));
    await tx.delete(allocations).where(eq(allocations.userId, userId));
    await tx
      .delete(portfolioAssumptions)
      .where(eq(portfolioAssumptions.userId, userId));
    await tx.delete(goals).where(eq(goals.userId, userId));
    await tx.delete(investments).where(eq(investments.userId, userId));

    const { data } = backup;

    if (data.assumptions) {
      await tx.insert(portfolioAssumptions).values({
        createdAt: new Date(data.assumptions.createdAt),
        currentYear: data.assumptions.currentYear,
        expectedReturnRate: data.assumptions.expectedReturnRate,
        inflationRate: data.assumptions.inflationRate,
        updatedAt: toNullableDate(data.assumptions.updatedAt),
        userId,
      });
    }

    const goalIdMap = new Map<number, number>();
    for (const goal of data.goals) {
      const [inserted] = await tx
        .insert(goals)
        .values({
          createdAt: new Date(goal.createdAt),
          name: goal.name,
          targetAmountMinor: goal.targetAmountMinor,
          targetYear: goal.targetYear,
          updatedAt: toNullableDate(goal.updatedAt),
          userId,
        })
        .returning({ id: goals.id });
      if (inserted) goalIdMap.set(goal.id, inserted.id);
    }

    const investmentIdMap = new Map<number, number>();
    for (const investment of data.investments) {
      const [inserted] = await tx
        .insert(investments)
        .values({
          category: investment.category,
          createdAt: new Date(investment.createdAt),
          currentNav: investment.currentNav,
          investmentType: investment.investmentType,
          isActive: investment.isActive,
          isin: investment.isin,
          monthlySipMinor: investment.monthlySipMinor,
          name: investment.name,
          navUpdatedAt: toNullableDate(investment.navUpdatedAt),
          tickerSymbol: investment.tickerSymbol,
          updatedAt: toNullableDate(investment.updatedAt),
          userId,
        })
        .returning({ id: investments.id });
      if (inserted) investmentIdMap.set(investment.id, inserted.id);
    }

    const allocationValues = data.allocations.map((allocation) => ({
      createdAt: new Date(allocation.createdAt),
      goalId: requireMapped(goalIdMap, allocation.goalId, "an allocation"),
      investmentId: requireMapped(
        investmentIdMap,
        allocation.investmentId,
        "an allocation",
      ),
      percentage: allocation.percentage,
      updatedAt: toNullableDate(allocation.updatedAt),
      userId,
    }));
    for (const chunk of chunks(allocationValues, INSERT_CHUNK_SIZE)) {
      await tx.insert(allocations).values(chunk);
    }

    const transactionValues = data.transactions.map((transaction) => ({
      amountMinor: transaction.amountMinor,
      createdAt: new Date(transaction.createdAt),
      investmentId: requireMapped(
        investmentIdMap,
        transaction.investmentId,
        "a transaction",
      ),
      nav: transaction.nav,
      notes: transaction.notes,
      transactionDate: new Date(transaction.transactionDate),
      type: transaction.type,
      units: transaction.units,
      updatedAt: toNullableDate(transaction.updatedAt),
      userId,
    }));
    for (const chunk of chunks(transactionValues, INSERT_CHUNK_SIZE)) {
      await tx.insert(transactions).values(chunk);
    }
  });

  return {
    allocations: backup.data.allocations.length,
    assumptions: backup.data.assumptions ? 1 : 0,
    goals: backup.data.goals.length,
    importedAt: new Date().toISOString(),
    investments: backup.data.investments.length,
    transactions: backup.data.transactions.length,
  };
}

function requireMapped(map: Map<number, number>, id: number, kind: string) {
  const mapped = map.get(id);
  if (mapped === undefined) {
    throw new Error(`Backup contains ${kind} with missing relations.`);
  }
  return mapped;
}

function toNullableDate(value: string | null) {
  return value ? new Date(value) : null;
}

function chunks<T>(items: T[], size: number) {
  const result: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    result.push(items.slice(index, index + size));
  }
  return result;
}
