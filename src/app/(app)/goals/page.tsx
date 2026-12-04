import type { Metadata } from "next";
import Link from "next/link";
import { TargetIcon } from "@phosphor-icons/react/ssr";

import { Amount } from "@/app/_components/amount";
import { EmptyState } from "@/app/_components/empty-state";
import {
  CreateButton,
  RowActions,
} from "@/app/_components/forms/entity-dialogs";
import { PageHeader } from "@/app/_components/page-header";
import { ProgressBar } from "@/app/_components/progress-bar";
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
import { formatPercent, money } from "@/lib/format";
import { cn } from "@/lib/utils";
import { requireSession } from "@/server/better-auth/server";
import { loadPortfolio } from "@/server/portfolio-data";

export const metadata: Metadata = { title: "Goals" };

export default async function GoalsPage() {
  const { user } = await requireSession();
  const { assumption, goals, totals } = await loadPortfolio(user.id);
  const sipNeededMinor = goals.reduce(
    (sum, goal) => sum + goal.sipNeededMinor,
    0,
  );
  const sipAllocatedMinor = goals.reduce(
    (sum, goal) => sum + goal.allocatedSipMinor,
    0,
  );

  return (
    <>
      <PageHeader
        actions={<CreateButton kind="goal" />}
        description={
          <>
            Targets are entered in today&apos;s money and grown at{" "}
            {formatPercent(assumption.inflationRate)} inflation from{" "}
            {assumption.currentYear}.{" "}
            <Link
              className="text-primary underline-offset-4 hover:underline"
              href="/assumptions"
            >
              Change assumptions
            </Link>
          </>
        }
        title="Goals"
      />

      <StatGrid>
        <StatCard
          detail={`${goals.length} goals, inflation-adjusted`}
          label="Total needed"
          value={money(totals.projectedNeedMinor)}
        />
        <StatCard
          detail={
            totals.projectedNeedMinor > 0
              ? `${formatPercent(totals.savedForGoalsMinor / totals.projectedNeedMinor)} of total`
              : "Allocate investments to goals"
          }
          label="Saved for goals"
          value={money(totals.savedForGoalsMinor)}
        />
        <StatCard
          detail={`At ${formatPercent(assumption.expectedReturnRate)} expected return`}
          label="SIP needed"
          value={money(sipNeededMinor)}
        />
        <StatCard
          detail={
            sipNeededMinor > 0
              ? `${formatPercent(sipAllocatedMinor / sipNeededMinor, { digits: 0 })} of what's needed`
              : "Monthly SIP mapped to goals"
          }
          label="SIP allocated"
          tone={
            sipNeededMinor > 0 && sipAllocatedMinor < sipNeededMinor
              ? "negative"
              : "default"
          }
          value={money(sipAllocatedMinor)}
        />
      </StatGrid>

      <Card className="gap-0 py-0">
        {goals.length > 0 ? (
          <Table className="min-w-[820px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Goal</TableHead>
                <TableHead className="text-right">Target today</TableHead>
                <TableHead className="text-right">Needed</TableHead>
                <TableHead className="w-64">Progress</TableHead>
                <TableHead className="text-right">
                  SIP needed / allocated
                </TableHead>
                <TableHead className="w-20">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {goals.map((goal) => {
                const yearsLeft = Math.max(
                  0,
                  goal.targetYear - assumption.currentYear,
                );
                const onTrack = goal.allocatedSipMinor >= goal.sipNeededMinor;

                return (
                  <TableRow key={goal.id}>
                    <TableCell>
                      <div className="font-medium">{goal.name}</div>
                      <div className="text-muted-foreground mt-0.5 text-xs">
                        {goal.targetYear} ·{" "}
                        {yearsLeft === 0
                          ? "this year"
                          : `${yearsLeft} ${yearsLeft === 1 ? "year" : "years"} left`}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-right">
                      <Amount value={money(goal.targetAmountMinor)} />
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      <Amount value={money(goal.projectedNeedMinor)} />
                    </TableCell>
                    <TableCell>
                      <div className="grid gap-1.5">
                        <div className="flex justify-between text-xs">
                          <Amount
                            className="font-medium"
                            value={money(goal.savedMinor)}
                          />
                          <span className="num text-muted-foreground">
                            {formatPercent(goal.progress, { digits: 0 })}
                          </span>
                        </div>
                        <ProgressBar
                          indicatorClassName={cn(
                            goal.progress >= 1 && "bg-positive",
                          )}
                          label={`${goal.name} progress`}
                          value={goal.progress}
                        />
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <span className="text-muted-foreground">
                          <Amount value={money(goal.sipNeededMinor)} /> /{" "}
                        </span>
                        <Amount
                          className="font-medium"
                          value={money(goal.allocatedSipMinor)}
                        />
                      </div>
                      <div className="mt-1">
                        {goal.progress >= 1 ? (
                          <Badge variant="secondary">Funded</Badge>
                        ) : onTrack ? (
                          <Badge variant="positive">On track</Badge>
                        ) : (
                          <Badge variant="negative">
                            Short by{" "}
                            <Amount
                              value={money(
                                goal.sipNeededMinor - goal.allocatedSipMinor,
                              )}
                            />
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <RowActions
                        id={goal.id}
                        kind="goal"
                        label={goal.name}
                        values={{
                          name: goal.name,
                          targetAmountMinor: goal.targetAmountMinor,
                          targetYear: goal.targetYear,
                        }}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <EmptyState
            action={<CreateButton kind="goal" size="sm" variant="outline" />}
            description="Retirement, a home, education: add what you are saving for and when."
            icon={<TargetIcon className="size-5" />}
            title="No goals yet"
          />
        )}
      </Card>
    </>
  );
}
