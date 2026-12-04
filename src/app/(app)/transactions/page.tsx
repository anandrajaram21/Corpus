import type { Metadata } from "next";
import Link from "next/link";
import { ReceiptIcon } from "@phosphor-icons/react/ssr";

import { Amount } from "@/app/_components/amount";
import { EmptyState } from "@/app/_components/empty-state";
import {
  CreateButton,
  RowActions,
} from "@/app/_components/forms/entity-dialogs";
import { FormOptionsProvider } from "@/app/_components/forms/form-options";
import { PageHeader } from "@/app/_components/page-header";
import { StatCard, StatGrid } from "@/app/_components/stat-card";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  formatDate,
  formatNav,
  formatUnits,
  money,
  toDateInputValue,
} from "@/lib/format";
import { isSameUtcMonth } from "@/lib/portfolio";
import { requireSession } from "@/server/better-auth/server";
import {
  loadFormOptions,
  loadInvestments,
  loadTransactions,
} from "@/server/portfolio-data";

export const metadata: Metadata = { title: "Transactions" };

/** Rows rendered by default; older rows are behind "Show all". */
const PAGE_SIZE = 100;

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ all?: string }>;
}) {
  const [{ user }, params] = await Promise.all([
    requireSession(),
    searchParams,
  ]);
  const showAll = params.all === "1";
  const [transactions, investments, formOptions] = await Promise.all([
    loadTransactions(user.id),
    loadInvestments(user.id),
    loadFormOptions(user.id, true),
  ]);
  const names = new Map(investments.map((item) => [item.id, item.name]));
  const now = new Date();
  const thisMonth = transactions.filter((item) =>
    isSameUtcMonth(item.transactionDate, now),
  );
  const sum = (items: typeof transactions, type: "buy" | "sell") =>
    items
      .filter((item) => item.type === type)
      .reduce((total, item) => total + item.amountMinor, 0);

  return (
    <FormOptionsProvider options={formOptions}>
      <PageHeader
        actions={<CreateButton kind="transaction" />}
        description="Every buy and sell, newest first. Dates and amounts drive XIRR."
        title="Transactions"
      />

      <StatGrid>
        <StatCard
          detail={plural(thisMonth.length, "transaction")}
          label="Bought this month"
          value={money(sum(thisMonth, "buy"))}
        />
        <StatCard
          detail="This month"
          label="Sold this month"
          value={money(sum(thisMonth, "sell"))}
        />
        <StatCard
          detail={plural(
            transactions.filter((item) => item.type === "buy").length,
            "buy",
          )}
          label="Total bought"
          value={money(sum(transactions, "buy"))}
        />
        <StatCard
          detail={plural(
            transactions.filter((item) => item.type === "sell").length,
            "sell",
          )}
          label="Total sold"
          value={money(sum(transactions, "sell"))}
        />
      </StatGrid>

      <Card className="gap-0 py-0">
        {transactions.length > 0 ? (
          <Table className="min-w-[860px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Date</TableHead>
                <TableHead>Investment</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Units</TableHead>
                <TableHead className="text-right">NAV</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead className="w-20">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(showAll ? transactions : transactions.slice(0, PAGE_SIZE)).map(
                (transaction) => {
                  const name = names.get(transaction.investmentId) ?? "Unknown";

                  return (
                    <TableRow key={transaction.id}>
                      <TableCell className="num text-muted-foreground">
                        {formatDate(transaction.transactionDate)}
                      </TableCell>
                      <TableCell className="max-w-64 truncate font-medium">
                        {name}
                      </TableCell>
                      <TableCell>
                        {transaction.type === "buy" ? (
                          <Badge variant="positive">Buy</Badge>
                        ) : (
                          <Badge variant="negative">Sell</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        <Amount value={money(transaction.amountMinor)} />
                      </TableCell>
                      <TableCell className="num text-muted-foreground text-right">
                        {formatUnits(transaction.units)}
                      </TableCell>
                      <TableCell className="num text-muted-foreground text-right">
                        {formatNav(transaction.nav)}
                      </TableCell>
                      <TableCell
                        className="text-muted-foreground max-w-48 truncate"
                        title={transaction.notes ?? undefined}
                      >
                        {transaction.notes}
                      </TableCell>
                      <TableCell>
                        <RowActions
                          id={transaction.id}
                          kind="transaction"
                          label={`${transaction.type === "buy" ? "Buy" : "Sell"} of ${name} on ${formatDate(transaction.transactionDate)}`}
                          values={{
                            amountMinor: transaction.amountMinor,
                            investmentId: transaction.investmentId,
                            nav: transaction.nav,
                            notes: transaction.notes,
                            transactionDate: toDateInputValue(
                              transaction.transactionDate,
                            ),
                            type: transaction.type,
                            units: transaction.units,
                          }}
                        />
                      </TableCell>
                    </TableRow>
                  );
                },
              )}
            </TableBody>
          </Table>
        ) : null}
        {transactions.length > PAGE_SIZE ? (
          <div className="text-muted-foreground flex items-center justify-between gap-3 border-t px-4 py-3 text-sm">
            <span>
              Showing {showAll ? transactions.length : PAGE_SIZE} of{" "}
              {transactions.length}
            </span>
            <Link
              className="text-primary font-medium underline-offset-4 hover:underline"
              href={showAll ? "/transactions" : "/transactions?all=1"}
              scroll={false}
            >
              {showAll ? `Show latest ${PAGE_SIZE}` : "Show all"}
            </Link>
          </div>
        ) : null}
        {transactions.length === 0 ? (
          <EmptyState
            action={
              investments.length > 0 ? (
                <CreateButton kind="transaction" size="sm" variant="outline" />
              ) : undefined
            }
            actionHref="/investments"
            actionLabel="Add an investment first"
            description="Record SIP instalments, lump sums and redemptions."
            icon={<ReceiptIcon className="size-5" />}
            title="No transactions yet"
          />
        ) : null}
      </Card>
    </FormOptionsProvider>
  );
}

function plural(count: number, noun: string) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}
