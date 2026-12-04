import type { Metadata } from "next";
import Link from "next/link";
import type { Icon } from "@phosphor-icons/react";
import {
  ArrowsSplitIcon,
  ChartLineUpIcon,
  ReceiptIcon,
  SlidersHorizontalIcon,
  TargetIcon,
} from "@phosphor-icons/react/ssr";

import { PageHeader } from "@/app/_components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireSession } from "@/server/better-auth/server";

export const metadata: Metadata = { title: "Guide" };

type GuideStep = {
  body: string;
  href: string;
  icon: Icon;
  title: string;
};

const workflowSteps: GuideStep[] = [
  {
    body: "Set the base year, inflation rate and expected return. Goal projections and required SIP estimates use these assumptions.",
    href: "/assumptions",
    icon: SlidersHorizontalIcon,
    title: "Set assumptions",
  },
  {
    body: "Add each financial target with today's target amount and target year. Corpus projects the future amount needed using inflation.",
    href: "/goals",
    icon: TargetIcon,
    title: "Add goals",
  },
  {
    body: "Add every mutual fund, ETF or stock with its type, quote identifier and monthly SIP. Stocks use Yahoo Finance; mutual funds use MFAPI scheme codes.",
    href: "/investments",
    icon: ChartLineUpIcon,
    title: "Add investments",
  },
  {
    body: "Record buys and sells with date, investment, amount and NAV. Units are calculated from amount divided by NAV and can be adjusted.",
    href: "/transactions",
    icon: ReceiptIcon,
    title: "Record transactions",
  },
  {
    body: "Map investments to goals with percentages. Goal progress is current investment value multiplied by these allocations.",
    href: "/allocations",
    icon: ArrowsSplitIcon,
    title: "Allocate to goals",
  },
];

const referenceItems = [
  {
    body: "Use a Yahoo Finance ticker for stocks and ETFs, and an MFAPI scheme code for mutual funds (search at mfapi.in). For Indian symbols without a suffix, NSE (.NS) and BSE (.BO) variants are tried too.",
    title: "Quote identifiers",
  },
  {
    body: "Live prices are cached briefly: mutual fund NAVs for 30 minutes (they change once a day) and stock prices for 5 minutes. If a source is unreachable, the last saved NAV is used.",
    title: "Prices",
  },
  {
    body: "Units held multiplied by the current NAV. If no NAV is available, Corpus falls back to the net amount invested.",
    title: "Current value",
  },
  {
    body: "Annualised return from dated cash flows (each transaction plus today's value). Periods under 30 days show n/a because annualised numbers would be misleading.",
    title: "XIRR",
  },
  {
    body: "A goal's saved amount is its allocated share of each investment's current value. Check allocation percentages if progress looks unexpected.",
    title: "Goal progress",
  },
  {
    body: "Export downloads all of your data as JSON. Import replaces everything in your account with the file contents.",
    title: "Backups",
  },
];

export default async function InstructionsPage() {
  await requireSession();

  return (
    <>
      <PageHeader
        description="How the pages fit together, and how the numbers are calculated."
        title="Guide"
      />

      <section aria-labelledby="workflow-heading" className="space-y-3">
        <h2 className="text-sm font-semibold" id="workflow-heading">
          Recommended workflow
        </h2>
        <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {workflowSteps.map((step, index) => {
            const StepIcon = step.icon;

            return (
              <li key={step.href}>
                <Link
                  className="bg-card hover:border-primary/40 flex h-full flex-col gap-3 rounded-xl border p-4 shadow-xs transition-colors"
                  href={step.href}
                >
                  <div className="flex items-center justify-between">
                    <span className="bg-accent text-accent-foreground flex size-8 items-center justify-center rounded-lg">
                      <StepIcon className="size-4" weight="bold" />
                    </span>
                    <span className="num text-muted-foreground text-xs font-medium">
                      0{index + 1}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold">{step.title}</h3>
                    <p className="text-muted-foreground mt-1 text-sm leading-6">
                      {step.body}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Reference</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-x-8 gap-y-5 md:grid-cols-2">
            {referenceItems.map((item) => (
              <div key={item.title}>
                <dt className="text-sm font-semibold">{item.title}</dt>
                <dd className="text-muted-foreground mt-1 text-sm leading-6">
                  {item.body}
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </>
  );
}
