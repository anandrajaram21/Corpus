import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  CircleIcon,
  ReceiptIcon,
  TargetIcon,
} from "@phosphor-icons/react/ssr";

import { Amount } from "@/app/_components/amount";
import { EmptyState } from "@/app/_components/empty-state";
import { CreateButton } from "@/app/_components/forms/entity-dialogs";
import { FormOptionsProvider } from "@/app/_components/forms/form-options";
import { PageHeader } from "@/app/_components/page-header";
import { ProgressBar } from "@/app/_components/progress-bar";
import { Delta, StatCard, StatGrid } from "@/app/_components/stat-card";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  formatDate,
  formatInrCompact,
  formatInrFull,
  formatMonth,
  formatPercent,
  money,
  percent,
  xirrDisplay,
} from "@/lib/format";
import { monthlyBuyTotals } from "@/lib/portfolio";
import { cn } from "@/lib/utils";
import { requireSession } from "@/server/better-auth/server";
import { loadFormOptions, loadPortfolio } from "@/server/portfolio-data";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const { user } = await requireSession();
  const [portfolio, formOptions] = await Promise.all([
    loadPortfolio(user.id),
    loadFormOptions(user.id, true),
  ]);
  const { totals } = portfolio;
  const investmentNames = new Map(
    portfolio.holdings.map((item) => [item.id, item.name]),
  );

  const checklist = [
    {
      done: portfolio.assumption.saved,
      href: "/assumptions",
      label: "Review inflation and return assumptions",
    },
    { done: portfolio.goals.length > 0, href: "/goals", label: "Add a goal" },
    {
      done: portfolio.holdings.length > 0,
      href: "/investments",
      label: "Add your investments",
    },
    {
      done: portfolio.transactions.length > 0,
      href: "/transactions",
      label: "Record transactions",
    },
    {
      done: portfolio.allocations.length > 0,
      href: "/allocations",
      label: "Allocate investments to goals",
    },
  ];
  const setupComplete = checklist.every((item) => item.done);
  const gainRatio =
    totals.investedMinor > 0 ? totals.gainMinor / totals.investedMinor : null;
  const mappedRatio =
    totals.activeMonthlySipMinor > 0
      ? totals.mappedSipMinor / totals.activeMonthlySipMinor
      : 0;

  return (
    <FormOptionsProvider options={formOptions}>
      <PageHeader
        actions={<CreateButton kind="transaction" />}
        description="Portfolio value, goal progress and recent activity."
        title="Dashboard"
      />

      <StatGrid>
        <StatCard
          detail={
            totals.investedMinor > 0 ? (
              <Delta
                ratio={gainRatio}
                value={money(totals.gainMinor, { sign: true })}
              />
            ) : (
              "No holdings yet"
            )
          }
          label="Portfolio value"
          value={money(totals.currentValueMinor)}
        />
        <StatCard
          detail={`${portfolio.holdings.length} investments`}
          label="Invested"
          value={money(totals.investedMinor)}
        />
        <StatCard
          detail="Annualised, all holdings"
          label="XIRR"
          tone={
            totals.xirr === null
              ? "default"
              : totals.xirr >= 0
                ? "positive"
                : "negative"
          }
          value={xirrDisplay(totals.xirr)}
        />
        <StatCard
          detail={`${formatPercent(mappedRatio, { digits: 0 })} mapped to goals`}
          label="Monthly SIP"
          value={money(totals.activeMonthlySipMinor)}
        />
      </StatGrid>

      {!setupComplete ? <SetupChecklist items={checklist} /> : null}

      <div className="grid gap-6 xl:grid-cols-3">
        <MonthlyInvestmentsCard
          months={monthlyBuyTotals(portfolio.transactions, 12)}
        />
        <HoldingsCard
          holdings={portfolio.holdings}
          totalMinor={totals.currentValueMinor}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Goals</CardTitle>
            <CardDescription>
              Saved so far vs. inflation-adjusted target
            </CardDescription>
            <CardAction>
              <Button asChild size="sm" variant="ghost">
                <Link href="/goals">
                  View all
                  <ArrowRightIcon />
                </Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            {portfolio.goals.length > 0 ? (
              <ul className="divide-y">
                {portfolio.goals.slice(0, 6).map((goal) => (
                  <li
                    className="grid gap-2 py-3 first:pt-0 last:pb-0"
                    key={goal.id}
                  >
                    <div className="flex items-baseline justify-between gap-4">
                      <p className="truncate text-sm font-medium">
                        {goal.name}
                        <span className="text-muted-foreground ml-2 text-xs font-normal">
                          {goal.targetYear}
                        </span>
                      </p>
                      <p className="text-muted-foreground shrink-0 text-xs">
                        <Amount
                          className="text-foreground font-medium"
                          value={money(goal.savedMinor)}
                        />{" "}
                        of <Amount value={money(goal.projectedNeedMinor)} />
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <ProgressBar
                        label={`${goal.name} progress`}
                        value={goal.progress}
                      />
                      <span className="num text-muted-foreground w-10 shrink-0 text-right text-xs">
                        {formatPercent(goal.progress, { digits: 0 })}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                actionHref="/goals"
                actionLabel="Add a goal"
                description="Goals turn your investments into a plan."
                icon={<TargetIcon className="size-5" />}
                title="No goals yet"
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription>Latest transactions</CardDescription>
            <CardAction>
              <Button asChild size="sm" variant="ghost">
                <Link href="/transactions">
                  View all
                  <ArrowRightIcon />
                </Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            {portfolio.transactions.length > 0 ? (
              <ul className="divide-y">
                {portfolio.transactions.slice(0, 6).map((transaction) => (
                  <li
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    key={transaction.id}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {investmentNames.get(transaction.investmentId)}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {formatDate(transaction.transactionDate)} ·{" "}
                        {transaction.type === "buy" ? "Buy" : "Sell"}
                      </p>
                    </div>
                    <Amount
                      className={cn(
                        "shrink-0 text-sm font-medium",
                        transaction.type === "sell" && "text-negative",
                      )}
                      value={money(
                        transaction.type === "sell"
                          ? -transaction.amountMinor
                          : transaction.amountMinor,
                        { sign: true },
                      )}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                description="Buys and sells show up here."
                icon={<ReceiptIcon className="size-5" />}
                title="No transactions yet"
              />
            )}
          </CardContent>
        </Card>
      </div>
    </FormOptionsProvider>
  );
}

function SetupChecklist({
  items,
}: {
  items: { done: boolean; href: string; label: string }[];
}) {
  const doneCount = items.filter((item) => item.done).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Get set up</CardTitle>
        <CardDescription>
          {doneCount} of {items.length} steps done. Each step makes projections
          more useful.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {items.map((item) => (
            <li key={item.href}>
              <Link
                className={cn(
                  "hover:bg-muted/60 flex h-full items-start gap-2 rounded-lg border p-3 text-sm transition-colors",
                  item.done && "text-muted-foreground",
                )}
                href={item.href}
              >
                {item.done ? (
                  <CheckCircleIcon
                    className="text-positive mt-0.5 size-4 shrink-0"
                    weight="fill"
                  />
                ) : (
                  <CircleIcon className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                )}
                {item.label}
              </Link>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

function MonthlyInvestmentsCard({
  months,
}: {
  months: { amountMinor: number; start: Date }[];
}) {
  const max = Math.max(...months.map((month) => month.amountMinor), 0);
  const total = months.reduce((sum, month) => sum + month.amountMinor, 0);

  return (
    <Card className="xl:col-span-2">
      <CardHeader>
        <CardTitle>Monthly investments</CardTitle>
        <CardDescription>Buys over the last 12 months</CardDescription>
        <CardAction className="text-right">
          <p className="text-lg font-semibold">
            <Amount value={money(total)} />
          </p>
          <p className="text-muted-foreground text-xs">12-month total</p>
        </CardAction>
      </CardHeader>
      <CardContent>
        {max > 0 ? (
          <div
            aria-label="Monthly buy amounts for the last 12 months"
            className="flex h-56 items-end gap-1.5 sm:gap-2.5"
            role="img"
          >
            {months.map((month, index) => {
              const height =
                month.amountMinor > 0
                  ? Math.max(4, (month.amountMinor / max) * 100)
                  : 0;
              const isCurrent = index === months.length - 1;

              return (
                <div
                  className="group/bar flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                  key={month.start.toISOString()}
                  title={`${formatMonth(month.start)} ${month.start.getUTCFullYear()}: ${formatInrFull(month.amountMinor)}`}
                >
                  <span className="num text-muted-foreground hidden text-[10px] opacity-0 transition-opacity group-hover/bar:opacity-100 sm:block">
                    {month.amountMinor > 0
                      ? formatInrCompact(month.amountMinor)
                      : ""}
                  </span>
                  <div className="bg-muted/60 relative flex w-full flex-1 items-end overflow-hidden rounded-md">
                    <div
                      className={cn(
                        "w-full rounded-md transition-colors",
                        isCurrent
                          ? "bg-primary"
                          : "bg-chart-1/45 group-hover/bar:bg-chart-1/70",
                      )}
                      style={{ height: `${height}%` }}
                    />
                  </div>
                  <span
                    className={cn(
                      "text-muted-foreground text-[11px]",
                      isCurrent && "text-foreground font-medium",
                    )}
                  >
                    {formatMonth(month.start)}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            description="Record buys to see your monthly investing rhythm."
            icon={<ReceiptIcon className="size-5" />}
            title="No buys in the last 12 months"
          />
        )}
      </CardContent>
    </Card>
  );
}

function HoldingsCard({
  holdings,
  totalMinor,
}: {
  holdings: {
    holding: { currentValueMinor: number };
    id: number;
    name: string;
  }[];
  totalMinor: number;
}) {
  const top = [...holdings]
    .filter((item) => item.holding.currentValueMinor > 0)
    .sort((a, b) => b.holding.currentValueMinor - a.holding.currentValueMinor);
  const shown = top.slice(0, 6);
  const otherMinor = top
    .slice(6)
    .reduce((sum, item) => sum + item.holding.currentValueMinor, 0);
  const colors = [
    "bg-chart-1",
    "bg-chart-2",
    "bg-chart-3",
    "bg-chart-4",
    "bg-chart-5",
    "bg-muted-foreground/60",
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Holdings</CardTitle>
        <CardDescription>Share of current value</CardDescription>
        <CardAction>
          <Button asChild size="sm" variant="ghost">
            <Link href="/investments">
              View all
              <ArrowRightIcon />
            </Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-4">
        {shown.length > 0 && totalMinor > 0 ? (
          <>
            <div className="flex h-2.5 overflow-hidden rounded-full">
              {shown.map((item, index) => (
                <div
                  className={colors[index]}
                  key={item.id}
                  style={{
                    width: `${(item.holding.currentValueMinor / totalMinor) * 100}%`,
                  }}
                />
              ))}
            </div>
            <ul className="space-y-2.5">
              {shown.map((item, index) => (
                <li className="flex items-center gap-3 text-sm" key={item.id}>
                  <span
                    className={cn(
                      "size-2.5 shrink-0 rounded-full",
                      colors[index],
                    )}
                  />
                  <span className="min-w-0 flex-1 truncate">{item.name}</span>
                  <Amount
                    className="text-muted-foreground shrink-0 text-xs"
                    value={percent(item.holding.currentValueMinor / totalMinor)}
                  />
                  <Amount
                    className="w-16 shrink-0 text-right font-medium"
                    value={money(item.holding.currentValueMinor)}
                  />
                </li>
              ))}
              {otherMinor > 0 ? (
                <li className="text-muted-foreground flex justify-between text-sm">
                  <span>{top.length - shown.length} more</span>
                  <Amount value={money(otherMinor)} />
                </li>
              ) : null}
            </ul>
          </>
        ) : (
          <EmptyState
            actionHref="/investments"
            actionLabel="Add investment"
            description="Holdings appear once you record transactions."
            title="Nothing held yet"
          />
        )}
      </CardContent>
    </Card>
  );
}
