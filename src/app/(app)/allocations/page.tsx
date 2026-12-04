import type { Metadata } from "next";
import { ArrowsSplitIcon, WarningIcon } from "@phosphor-icons/react/ssr";

import { Amount } from "@/app/_components/amount";
import { EmptyState } from "@/app/_components/empty-state";
import {
  CreateButton,
  RowActions,
} from "@/app/_components/forms/entity-dialogs";
import { FormOptionsProvider } from "@/app/_components/forms/form-options";
import { PageHeader } from "@/app/_components/page-header";
import { StatCard, StatGrid } from "@/app/_components/stat-card";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPercent, money, percent } from "@/lib/format";
import { requireSession } from "@/server/better-auth/server";
import {
  loadAllocations,
  loadFormOptions,
  loadGoals,
  loadInvestments,
} from "@/server/portfolio-data";

export const metadata: Metadata = { title: "Allocations" };

export default async function AllocationsPage() {
  const { user } = await requireSession();
  const [allocations, investments, goals, formOptions] = await Promise.all([
    loadAllocations(user.id),
    loadInvestments(user.id),
    loadGoals(user.id),
    loadFormOptions(user.id, false),
  ]);
  const investmentById = new Map(investments.map((item) => [item.id, item]));
  const goalById = new Map(goals.map((goal) => [goal.id, goal]));

  const rows = allocations
    .map((allocation) => {
      const investment = investmentById.get(allocation.investmentId);
      const goal = goalById.get(allocation.goalId);
      return investment && goal ? { ...allocation, goal, investment } : null;
    })
    .filter((row) => row !== null)
    .sort(
      (a, b) =>
        a.investment.name.localeCompare(b.investment.name) ||
        a.goal.targetYear - b.goal.targetYear,
    );

  const allocatedByInvestment = new Map<number, number>();
  for (const row of rows) {
    allocatedByInvestment.set(
      row.investmentId,
      (allocatedByInvestment.get(row.investmentId) ?? 0) + row.percentage,
    );
  }
  const activeSipMinor = investments
    .filter((item) => item.isActive)
    .reduce((sum, item) => sum + item.monthlySipMinor, 0);
  const mappedSipMinor = investments
    .filter((item) => item.isActive)
    .reduce(
      (sum, item) =>
        sum +
        item.monthlySipMinor *
          Math.min(allocatedByInvestment.get(item.id) ?? 0, 1),
      0,
    );
  const partial = investments.filter((item) => {
    const allocated = allocatedByInvestment.get(item.id) ?? 0;
    return Math.abs(allocated - 1) > 0.0001;
  });

  return (
    <FormOptionsProvider options={formOptions}>
      <PageHeader
        actions={<CreateButton kind="allocation" />}
        description="Split each investment across goals. Goal progress uses these percentages."
        title="Allocations"
      />

      <StatGrid>
        <StatCard
          detail={`${goals.length} goals, ${investments.length} investments`}
          label="Allocations"
          value={String(rows.length)}
        />
        <StatCard
          detail="Monthly SIP mapped to goals"
          label="Mapped SIP"
          value={money(Math.round(mappedSipMinor))}
        />
        <StatCard
          detail="Monthly SIP not yet mapped"
          label="Unallocated SIP"
          tone={activeSipMinor - mappedSipMinor > 0.5 ? "negative" : "default"}
          value={money(Math.round(activeSipMinor - mappedSipMinor))}
        />
        <StatCard
          detail="Not exactly 100% allocated"
          label="Needs attention"
          tone={partial.length > 0 ? "negative" : "default"}
          value={String(partial.length)}
        />
      </StatGrid>

      {partial.length > 0 && investments.length > 0 ? (
        <div className="bg-card flex gap-3 rounded-xl border p-4 text-sm">
          <WarningIcon
            className="text-chart-3 mt-0.5 size-5 shrink-0"
            weight="fill"
          />
          <div>
            <p className="font-medium">
              Some investments are not fully allocated
            </p>
            <ul className="text-muted-foreground mt-1 flex flex-wrap gap-x-4 gap-y-1">
              {partial.map((item) => (
                <li key={item.id}>
                  {item.name}:{" "}
                  <span className="num text-foreground">
                    {formatPercent(allocatedByInvestment.get(item.id) ?? 0)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      <Card className="gap-0 py-0">
        {rows.length > 0 ? (
          <Table className="min-w-[680px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Investment</TableHead>
                <TableHead>Goal</TableHead>
                <TableHead className="text-right">Share</TableHead>
                <TableHead className="text-right">Monthly flow</TableHead>
                <TableHead className="w-20">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="max-w-64 truncate font-medium">
                    {row.investment.name}
                  </TableCell>
                  <TableCell>
                    {row.goal.name}
                    <span className="text-muted-foreground ml-2 text-xs">
                      {row.goal.targetYear}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Amount value={percent(row.percentage)} />
                  </TableCell>
                  <TableCell className="text-muted-foreground text-right">
                    <Amount
                      value={money(
                        Math.round(
                          row.investment.monthlySipMinor * row.percentage,
                        ),
                      )}
                    />
                  </TableCell>
                  <TableCell>
                    <RowActions
                      id={row.id}
                      kind="allocation"
                      label={`${row.investment.name} to ${row.goal.name}`}
                      values={{
                        goalId: row.goalId,
                        investmentId: row.investmentId,
                        percentage: row.percentage,
                      }}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState
            action={
              goals.length > 0 && investments.length > 0 ? (
                <CreateButton kind="allocation" size="sm" variant="outline" />
              ) : undefined
            }
            actionHref={goals.length === 0 ? "/goals" : "/investments"}
            actionLabel={
              goals.length === 0
                ? "Add a goal first"
                : "Add an investment first"
            }
            description="Map investments to goals to track how close each goal is."
            icon={<ArrowsSplitIcon className="size-5" />}
            title="No allocations yet"
          />
        )}
      </Card>
    </FormOptionsProvider>
  );
}
