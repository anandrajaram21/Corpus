import { createClient } from "@libsql/client";
import {
  generateSQLiteDrizzleJson,
  generateSQLiteMigration,
} from "drizzle-kit/api";
import { drizzle } from "drizzle-orm/libsql";
import { beforeEach, describe, expect, it } from "vitest";

import {
  BACKUP_APP,
  parseBackup,
  serializeBackup,
  type FinanceBackup,
} from "@/lib/backup";
import * as schema from "@/server/db/schema";
import { exportFinanceBackup, importFinanceBackup } from "./data-backup";

const created = new Date("2025-01-01T00:00:00.000Z");

async function createTestDatabase() {
  const client = createClient({ url: ":memory:" });
  const statements = await generateSQLiteMigration(
    await generateSQLiteDrizzleJson({}),
    await generateSQLiteDrizzleJson(schema),
  );
  for (const statement of statements) await client.execute(statement);
  await client.execute("PRAGMA foreign_keys = ON");

  return drizzle(client, { schema });
}

async function seedUser(
  db: Awaited<ReturnType<typeof createTestDatabase>>,
  userId: string,
) {
  await db
    .insert(schema.user)
    .values({ email: `${userId}@example.com`, id: userId });
  await db.insert(schema.portfolioAssumptions).values({
    currentYear: 2026,
    expectedReturnRate: 0.11,
    inflationRate: 0.06,
    userId,
  });
  const [retirement, home] = await db
    .insert(schema.goals)
    .values([
      {
        name: "Retirement",
        targetAmountMinor: 5_00_00_000_00,
        targetYear: 2048,
        userId,
      },
      {
        name: "Home",
        targetAmountMinor: 40_00_000_00,
        targetYear: 2031,
        userId,
      },
    ])
    .returning();
  const [index, gold] = await db
    .insert(schema.investments)
    .values([
      {
        currentNav: 180.85,
        investmentType: "mutual_fund",
        monthlySipMinor: 15_000_00,
        name: "Nifty 50 Index Fund",
        navUpdatedAt: created,
        tickerSymbol: "120716",
        userId,
      },
      {
        investmentType: "stock",
        isin: "INF204KB17I5",
        monthlySipMinor: 0,
        name: "Gold BeES",
        tickerSymbol: "GOLDBEES",
        userId,
      },
    ])
    .returning();
  await db.insert(schema.allocations).values([
    {
      goalId: retirement!.id,
      investmentId: index!.id,
      percentage: 0.7,
      userId,
    },
    { goalId: home!.id, investmentId: index!.id, percentage: 0.3, userId },
    { goalId: home!.id, investmentId: gold!.id, percentage: 1, userId },
  ]);
  await db.insert(schema.transactions).values([
    {
      amountMinor: 15_000_00,
      investmentId: index!.id,
      nav: 150.25,
      notes: "Monthly SIP",
      transactionDate: new Date("2025-06-05T00:00:00.000Z"),
      type: "buy",
      units: 99.834,
      userId,
    },
    {
      amountMinor: 8_000_00,
      investmentId: gold!.id,
      nav: 80,
      notes: null,
      transactionDate: new Date("2025-08-01T00:00:00.000Z"),
      type: "sell",
      units: 100,
      userId,
    },
  ]);
}

/** Replaces database ids with names so two exports can be compared. */
function normalize(backup: FinanceBackup) {
  const goalNames = new Map(
    backup.data.goals.map((goal) => [goal.id, goal.name]),
  );
  const investmentNames = new Map(
    backup.data.investments.map((item) => [item.id, item.name]),
  );
  const strip = <
    T extends { id: number; createdAt: string; updatedAt: string | null },
  >(
    row: T,
  ) => {
    const { id: _id, ...rest } = row;
    return rest;
  };

  return {
    allocations: backup.data.allocations
      .map((allocation) => ({
        ...strip(allocation),
        goalId: goalNames.get(allocation.goalId),
        investmentId: investmentNames.get(allocation.investmentId),
      }))
      .sort((a, b) =>
        `${a.investmentId}${a.goalId}`.localeCompare(
          `${b.investmentId}${b.goalId}`,
        ),
      ),
    assumptions: backup.data.assumptions
      ? strip(backup.data.assumptions)
      : null,
    goals: backup.data.goals.map(strip),
    investments: backup.data.investments.map(strip),
    transactions: backup.data.transactions.map((transaction) => ({
      ...strip(transaction),
      investmentId: investmentNames.get(transaction.investmentId),
    })),
  };
}

describe("backup format", () => {
  it("serializes rows and parses them back unchanged", () => {
    const backup = serializeBackup(
      {
        allocations: [
          {
            createdAt: created,
            goalId: 1,
            id: 5,
            investmentId: 2,
            percentage: 0.5,
            updatedAt: null,
          },
        ],
        assumption: null,
        goals: [
          {
            createdAt: created,
            id: 1,
            name: "Car",
            targetAmountMinor: 100,
            targetYear: 2030,
            updatedAt: created,
          },
        ],
        investments: [
          {
            category: null,
            createdAt: created,
            currentNav: null,
            id: 2,
            investmentType: "stock",
            isActive: true,
            isin: null,
            monthlySipMinor: 0,
            name: "INFY",
            navUpdatedAt: null,
            tickerSymbol: "INFY",
            updatedAt: null,
          },
        ],
        transactions: [],
      },
      created,
    );

    expect(backup.app).toBe(BACKUP_APP);
    expect(parseBackup(JSON.parse(JSON.stringify(backup)))).toEqual(backup);
  });

  it("accepts backups exported before the rename", () => {
    const legacy = {
      app: "finmaxxing",
      data: {
        allocations: [],
        assumptions: null,
        goals: [],
        investments: [],
        transactions: [],
      },
      exportedAt: created.toISOString(),
      formatVersion: 1,
    };
    expect(parseBackup(legacy).app).toBe("finmaxxing");
  });

  it("rejects foreign files and dangling references", () => {
    expect(() => parseBackup({ app: "other" })).toThrow();
    expect(() =>
      parseBackup({
        app: BACKUP_APP,
        data: {
          allocations: [],
          assumptions: null,
          goals: [],
          investments: [],
          transactions: [
            {
              amountMinor: 100,
              createdAt: created.toISOString(),
              id: 1,
              investmentId: 99,
              nav: 1,
              notes: null,
              transactionDate: created.toISOString(),
              type: "buy",
              units: 1,
              updatedAt: null,
            },
          ],
        },
        exportedAt: created.toISOString(),
        formatVersion: 1,
      }),
    ).toThrow(/missing relations/);
  });
});

describe("export/import round trip (in-memory SQLite)", () => {
  let db: Awaited<ReturnType<typeof createTestDatabase>>;

  beforeEach(async () => {
    db = await createTestDatabase();
    await seedUser(db, "alice");
    await db
      .insert(schema.user)
      .values({ email: "bob@example.com", id: "bob" });
  });

  it("restores every record for another user", async () => {
    const exported = await exportFinanceBackup(db, "alice");
    const viaJson: unknown = JSON.parse(JSON.stringify(exported));

    const result = await importFinanceBackup(db, "bob", viaJson);
    expect(result).toMatchObject({
      allocations: 3,
      assumptions: 1,
      goals: 2,
      investments: 2,
      transactions: 2,
    });

    const restored = await exportFinanceBackup(db, "bob");
    expect(normalize(restored)).toEqual(normalize(exported));
  });

  it("replaces existing data and leaves other users untouched", async () => {
    const backup = await exportFinanceBackup(db, "alice");
    await importFinanceBackup(db, "bob", backup);
    await importFinanceBackup(db, "bob", backup);

    const bob = await exportFinanceBackup(db, "bob");
    expect(bob.data.goals).toHaveLength(2);
    expect(bob.data.transactions).toHaveLength(2);

    const alice = await exportFinanceBackup(db, "alice");
    expect(normalize(alice)).toEqual(normalize(backup));
  });

  it("keeps existing data when the backup is invalid", async () => {
    await importFinanceBackup(
      db,
      "bob",
      await exportFinanceBackup(db, "alice"),
    );
    await expect(
      importFinanceBackup(db, "bob", { app: "corpus" }),
    ).rejects.toThrow();

    const bob = await exportFinanceBackup(db, "bob");
    expect(bob.data.investments).toHaveLength(2);
  });
});
