import Link from "next/link";
import {
  ArrowRightIcon,
  ArrowsSplitIcon,
  ChartLineUpIcon,
  LockKeyIcon,
  ShieldCheckIcon,
  TargetIcon,
} from "@phosphor-icons/react/ssr";

import { AuthAction } from "@/app/_components/auth-action";
import { Brand } from "@/app/_components/brand";
import { ProgressBar } from "@/app/_components/progress-bar";
import { ThemeToggle } from "@/app/_components/theme-toggle";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { getSession } from "@/server/better-auth/server";

const features = [
  {
    body: "Mutual funds via MFAPI scheme codes, stocks and ETFs via Yahoo Finance. Current value, gain and XIRR per holding.",
    icon: ChartLineUpIcon,
    title: "Live portfolio",
  },
  {
    body: "Targets in today's money, grown with your inflation assumption, with the monthly SIP each goal needs.",
    icon: TargetIcon,
    title: "Goal planning",
  },
  {
    body: "Split every investment across goals and see exactly how much of each goal is already funded.",
    icon: ArrowsSplitIcon,
    title: "Allocations",
  },
];

const exampleGoals = [
  { name: "Retirement", progress: 0.32, saved: "₹48.2L", year: 2048 },
  { name: "Home down payment", progress: 0.58, saved: "₹23.1L", year: 2031 },
  { name: "Child education", progress: 0.21, saved: "₹6.4L", year: 2038 },
];

type HomePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  const [session, params] = await Promise.all([getSession(), searchParams]);
  const signedIn = Boolean(session);
  const authRequired = params.auth === "required";

  return (
    <div className="bg-background text-foreground relative min-h-dvh overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(60%_60%_at_50%_0%,oklch(0.9_0.06_185/0.55),transparent)] dark:bg-[radial-gradient(60%_60%_at_50%_0%,oklch(0.35_0.06_190/0.45),transparent)]"
      />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 sm:px-6 lg:px-8">
        <header className="flex h-16 items-center justify-between gap-4">
          <Brand />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {signedIn ? (
              <Button asChild size="sm">
                <Link href="/dashboard">
                  Open dashboard
                  <ArrowRightIcon />
                </Link>
              </Button>
            ) : (
              <AuthAction signedIn={false} size="sm" />
            )}
          </div>
        </header>

        {authRequired && !signedIn ? (
          <div
            className="bg-card mt-2 flex flex-col gap-3 rounded-xl border p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between"
            role="status"
          >
            <div className="flex items-start gap-3">
              <LockKeyIcon className="text-primary mt-0.5 size-5 shrink-0" />
              <div>
                <p className="text-sm font-medium">Sign in to continue</p>
                <p className="text-muted-foreground text-sm">
                  Your portfolio is private to your account.
                </p>
              </div>
            </div>
            <AuthAction signedIn={false} />
          </div>
        ) : null}

        <main className="grid flex-1 items-center gap-12 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
          <section>
            <p className="text-primary flex items-center gap-2 text-sm font-medium">
              <ShieldCheckIcon className="size-4" weight="bold" />
              Private by default
            </p>
            <h1 className="mt-4 max-w-xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              Every goal, SIP and holding in one calm view.
            </h1>
            <p className="text-muted-foreground mt-5 max-w-lg text-base leading-7">
              {siteConfig.name} tracks your mutual funds and stocks, computes
              XIRR, and shows how close each goal is, in rupees, with Indian
              number formatting.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              {signedIn ? (
                <Button asChild size="lg">
                  <Link href="/dashboard">
                    Open dashboard
                    <ArrowRightIcon />
                  </Link>
                </Button>
              ) : (
                <AuthAction signedIn={false} size="lg" />
              )}
            </div>
          </section>

          <section
            aria-label="Example dashboard"
            className="bg-card rounded-2xl border p-5 shadow-xl shadow-black/5 sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-muted-foreground text-sm">Portfolio value</p>
                <p className="num mt-1 text-3xl font-semibold tracking-tight">
                  ₹78.4L
                </p>
                <p className="num text-positive mt-1 text-sm font-medium">
                  +₹14.9L (+23.5%)
                </p>
              </div>
              <div className="text-right">
                <p className="text-muted-foreground text-sm">XIRR</p>
                <p className="num text-positive mt-1 text-xl font-semibold">
                  +13.2%
                </p>
              </div>
            </div>
            <div className="mt-6 space-y-4">
              {exampleGoals.map((goal) => (
                <div className="grid gap-1.5" key={goal.name}>
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">
                      {goal.name}
                      <span className="text-muted-foreground ml-2 text-xs font-normal">
                        {goal.year}
                      </span>
                    </span>
                    <span className="num text-muted-foreground">
                      {goal.saved}
                    </span>
                  </div>
                  <ProgressBar label={goal.name} value={goal.progress} />
                </div>
              ))}
            </div>
            <p className="text-muted-foreground mt-6 text-xs">Example data</p>
          </section>
        </main>

        <section className="grid gap-4 pb-16 md:grid-cols-3">
          {features.map((feature) => {
            const FeatureIcon = feature.icon;

            return (
              <div className="rounded-xl border p-5" key={feature.title}>
                <FeatureIcon className="text-primary size-5" weight="bold" />
                <h2 className="mt-3 text-sm font-semibold">{feature.title}</h2>
                <p className="text-muted-foreground mt-1 text-sm leading-6">
                  {feature.body}
                </p>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
