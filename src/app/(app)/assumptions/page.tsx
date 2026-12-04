import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { PageHeader } from "@/app/_components/page-header";
import { StatCard } from "@/app/_components/stat-card";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatInrCompact, formatPercent, percent } from "@/lib/format";
import { monthlySipNeededMinor, projectAmountMinor } from "@/lib/portfolio";
import { db } from "@/server/db";
import { portfolioAssumptions } from "@/server/db/schema";
import { requireSession } from "@/server/better-auth/server";
import { loadAssumption } from "@/server/portfolio-data";

export const metadata: Metadata = { title: "Assumptions" };

export default async function AssumptionsPage() {
  const { user } = await requireSession();
  const assumption = await loadAssumption(user.id);
  // Illustration: what ₹10L in today's money means 10 years out.
  const exampleMinor = 10_00_000_00;
  const exampleYear = assumption.currentYear + 10;
  const exampleFuture = projectAmountMinor(
    exampleMinor,
    exampleYear,
    assumption.currentYear,
    assumption.inflationRate,
  );
  const exampleSip = monthlySipNeededMinor(
    exampleFuture,
    exampleYear,
    assumption.currentYear,
    assumption.expectedReturnRate,
  );

  return (
    <>
      <PageHeader
        description="The planning model behind goal projections and required SIPs."
        title="Assumptions"
      />

      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard
          detail={assumption.saved ? "Projection start" : "Default"}
          label="Base year"
          value={String(assumption.currentYear)}
        />
        <StatCard
          detail="Annual"
          label="Inflation"
          value={percent(assumption.inflationRate)}
        />
        <StatCard
          detail="Annual portfolio return"
          label="Expected return"
          value={percent(assumption.expectedReturnRate)}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <Card>
          <form action={saveAssumptions} className="contents">
            <CardHeader>
              <CardTitle>Projection inputs</CardTitle>
              <CardDescription>
                Changes apply immediately to every goal.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <NumberField
                defaultValue={assumption.currentYear}
                label="Base year"
                max={2200}
                min={1900}
                name="currentYear"
                step={1}
              />
              <NumberField
                defaultValue={toPercentInput(assumption.inflationRate)}
                label="Inflation (%)"
                max={100}
                min={0}
                name="inflationRate"
                step={0.1}
              />
              <NumberField
                defaultValue={toPercentInput(assumption.expectedReturnRate)}
                label="Expected return (%)"
                max={100}
                min={0}
                name="expectedReturnRate"
                step={0.1}
              />
            </CardContent>
            <CardFooter className="justify-end">
              <Button type="submit">Save assumptions</Button>
            </CardFooter>
          </form>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>What this means</CardTitle>
            <CardDescription>With the current inputs</CardDescription>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-3 text-sm">
            <p>
              A goal of{" "}
              <strong className="text-foreground num">
                {formatInrCompact(exampleMinor)}
              </strong>{" "}
              in today&apos;s money for {exampleYear} needs{" "}
              <strong className="text-foreground num">
                {formatInrCompact(exampleFuture)}
              </strong>{" "}
              at {formatPercent(assumption.inflationRate)} inflation.
            </p>
            <p>
              Reaching it at {formatPercent(assumption.expectedReturnRate)} a
              year takes a SIP of about{" "}
              <strong className="text-foreground num">
                {formatInrCompact(exampleSip)}
              </strong>{" "}
              per month.
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function NumberField({
  defaultValue,
  label,
  max,
  min,
  name,
  step,
}: {
  defaultValue: number;
  label: string;
  max: number;
  min: number;
  name: string;
  step: number;
}) {
  return (
    <label className="grid gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <Input
        defaultValue={defaultValue}
        inputMode="decimal"
        max={max}
        min={min}
        name={name}
        required
        step={step}
        type="number"
      />
    </label>
  );
}

async function saveAssumptions(formData: FormData) {
  "use server";

  const { user } = await requireSession();
  const currentYear = parseYear(formData.get("currentYear"));
  const inflationRate = parsePercent(formData.get("inflationRate"));
  const expectedReturnRate = parsePercent(formData.get("expectedReturnRate"));

  await db
    .insert(portfolioAssumptions)
    .values({ currentYear, expectedReturnRate, inflationRate, userId: user.id })
    .onConflictDoUpdate({
      set: {
        currentYear,
        expectedReturnRate,
        inflationRate,
        updatedAt: new Date(),
      },
      target: portfolioAssumptions.userId,
    });

  revalidatePath("/", "layout");
  redirect("/assumptions");
}

function parseYear(value: FormDataEntryValue | null) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1900 || parsed > 2200) {
    throw new Error("Base year must be between 1900 and 2200.");
  }
  return parsed;
}

function parsePercent(value: FormDataEntryValue | null) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
    throw new Error("Rates must be between 0 and 100 percent.");
  }
  return parsed / 100;
}

function toPercentInput(value: number) {
  return Number((value * 100).toFixed(2));
}
