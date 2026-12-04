import type { Metadata } from "next";
import { ChartLineUpIcon } from "@phosphor-icons/react/ssr";

import { Amount } from "@/app/_components/amount";
import { EmptyState } from "@/app/_components/empty-state";
import { ExpandableRow } from "@/app/_components/expandable-row";
import {
  CreateButton,
  RowActions,
} from "@/app/_components/forms/entity-dialogs";
import { PageHeader } from "@/app/_components/page-header";
import { Delta, StatCard, StatGrid } from "@/app/_components/stat-card";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  formatDate,
  formatNav,
  formatUnits,
  money,
  xirrDisplay,
} from "@/lib/format";
import { formatInvestmentType } from "@/lib/investments";
import { cn } from "@/lib/utils";
import { requireSession } from "@/server/better-auth/server";
import { loadPortfolio } from "@/server/portfolio-data";

export const metadata: Metadata = { title: "Investments" };

export default async function InvestmentsPage() {
  const { user } = await requireSession();
  const { holdings, totals } = await loadPortfolio(user.id);
  const sorted = [...holdings].sort(
    (a, b) => b.holding.currentValueMinor - a.holding.currentValueMinor,
  );
  const latestNav = holdings.reduce<Date | null>(
    (latest, item) =>
      item.navUpdatedAt && (!latest || item.navUpdatedAt > latest)
        ? item.navUpdatedAt
        : latest,
    null,
  );
  const liveCount = holdings.filter((item) => item.marketQuote).length;

  return (
    <>
      <PageHeader
        actions={<CreateButton kind="investment" />}
        description="Mutual funds, stocks and ETFs with live NAVs, returns and SIPs."
        title="Investments"
      />

      <StatGrid>
        <StatCard
          detail={
            totals.investedMinor > 0 ? (
              <Delta
                ratio={
                  totals.investedMinor > 0
                    ? totals.gainMinor / totals.investedMinor
                    : null
                }
                value={money(totals.gainMinor, { sign: true })}
              />
            ) : (
              "No holdings yet"
            )
          }
          label="Current value"
          value={money(totals.currentValueMinor)}
        />
        <StatCard
          detail="Net of sells"
          label="Invested"
          value={money(totals.investedMinor)}
        />
        <StatCard
          detail={
            latestNav ? `Latest NAV ${formatDate(latestNav)}` : "Needs NAVs"
          }
          label="Portfolio XIRR"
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
          detail={`${liveCount} of ${holdings.length} priced live`}
          label="Monthly SIP"
          value={money(totals.activeMonthlySipMinor)}
        />
      </StatGrid>

      <Card className="gap-0 py-0">
        {sorted.length > 0 ? (
          <Table className="min-w-[860px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-10" />
                <TableHead>Investment</TableHead>
                <TableHead className="text-right">Invested</TableHead>
                <TableHead className="text-right">Current value</TableHead>
                <TableHead className="text-right">Gain</TableHead>
                <TableHead className="text-right">XIRR</TableHead>
                <TableHead className="text-right">SIP</TableHead>
                <TableHead className="w-20">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((item) => {
                const { holding } = item;
                const gainMinor =
                  holding.currentValueMinor - holding.investedMinor;

                return (
                  <ExpandableRow
                    className={cn(!item.isActive && "text-muted-foreground")}
                    colSpan={8}
                    details={<InvestmentDetails item={item} />}
                    key={item.id}
                    label={item.name}
                  >
                    <TableCell className="max-w-72">
                      <div className="truncate font-medium">{item.name}</div>
                      <div className="text-muted-foreground mt-0.5 flex items-center gap-2 text-xs">
                        <span className="font-mono">{item.tickerSymbol}</span>
                        <Badge
                          className="h-4 px-1.5 text-[10px]"
                          variant="secondary"
                        >
                          {formatInvestmentType(item.investmentType)}
                        </Badge>
                        {!item.marketQuote ? (
                          <span title="Live quote unavailable; using saved NAV">
                            saved NAV
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Amount value={money(holding.investedMinor)} />
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      <Amount value={money(holding.currentValueMinor)} />
                    </TableCell>
                    <TableCell className="text-right">
                      {holding.investedMinor > 0 ? (
                        <Delta value={money(gainMinor, { sign: true })} />
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "text-right",
                        holding.xirr !== null &&
                          (holding.xirr >= 0
                            ? "text-positive"
                            : "text-negative"),
                      )}
                    >
                      <Amount value={xirrDisplay(holding.xirr)} />
                    </TableCell>
                    <TableCell className="text-muted-foreground text-right">
                      {item.monthlySipMinor > 0 ? (
                        <Amount value={money(item.monthlySipMinor)} />
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      <RowActions
                        id={item.id}
                        kind="investment"
                        label={item.name}
                        values={{
                          investmentType: item.investmentType,
                          monthlySipMinor: item.monthlySipMinor,
                          name: item.name,
                          tickerSymbol: item.tickerSymbol,
                        }}
                      />
                    </TableCell>
                  </ExpandableRow>
                );
              })}
            </TableBody>
            <TableFooter>
              <TableRow className="hover:bg-transparent">
                <TableCell />
                <TableCell>Total</TableCell>
                <TableCell className="text-right">
                  <Amount value={money(totals.investedMinor)} />
                </TableCell>
                <TableCell className="text-right">
                  <Amount value={money(totals.currentValueMinor)} />
                </TableCell>
                <TableCell className="text-right">
                  <Delta value={money(totals.gainMinor, { sign: true })} />
                </TableCell>
                <TableCell className="text-right">
                  <Amount value={xirrDisplay(totals.xirr)} />
                </TableCell>
                <TableCell className="text-right">
                  <Amount value={money(totals.activeMonthlySipMinor)} />
                </TableCell>
                <TableCell />
              </TableRow>
            </TableFooter>
          </Table>
        ) : (
          <EmptyState
            action={
              <CreateButton kind="investment" size="sm" variant="outline" />
            }
            description="Add a mutual fund (MFAPI scheme code) or a stock/ETF (Yahoo ticker) to start tracking."
            icon={<ChartLineUpIcon className="size-5" />}
            title="No investments yet"
          />
        )}
      </Card>
    </>
  );
}

function InvestmentDetails({
  item,
}: {
  item: Awaited<ReturnType<typeof loadPortfolio>>["holdings"][number];
}) {
  const source = item.marketQuote
    ? `${item.marketQuote.source === "mfapi" ? "MFAPI" : "Yahoo"} · ${item.marketQuote.sourceSymbol}`
    : "Saved value";
  const details: { label: string; value: React.ReactNode }[] = [
    { label: "Units held", value: formatUnits(item.holding.netUnits) },
    { label: "Average buy NAV", value: formatNav(item.holding.averageNav) },
    { label: "Current NAV", value: formatNav(item.currentNav ?? null) },
    {
      label: "NAV date",
      value: item.navUpdatedAt ? formatDate(item.navUpdatedAt) : "n/a",
    },
    { label: "Price source", value: source },
    { label: "Currency", value: item.marketQuote?.currency ?? "n/a" },
    {
      label: "Transactions",
      value: `${item.holding.buyCount} buys, ${item.holding.sellCount} sells`,
    },
    {
      label: "Sold so far",
      value: <Amount value={money(item.holding.totalSoldMinor)} />,
    },
  ];

  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
      {details.map((detail) => (
        <div className="min-w-0" key={detail.label}>
          <dt className="text-muted-foreground text-xs">{detail.label}</dt>
          <dd className="num mt-0.5 truncate text-sm font-medium">
            {detail.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
