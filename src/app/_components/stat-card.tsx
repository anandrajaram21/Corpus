import type { ReactNode } from "react";

import { Amount } from "@/app/_components/amount";
import type { NumberDisplayValue } from "@/lib/format";
import { cn } from "@/lib/utils";

export function StatCard({
  detail,
  label,
  tone = "default",
  value,
}: {
  detail?: ReactNode;
  label: string;
  tone?: "default" | "positive" | "negative";
  value: NumberDisplayValue | string;
}) {
  return (
    <div className="bg-card text-card-foreground rounded-xl border p-4 shadow-xs sm:p-5">
      <p className="text-muted-foreground text-sm">{label}</p>
      <p
        className={cn(
          "mt-1.5 text-2xl font-semibold tracking-tight",
          tone === "positive" && "text-positive",
          tone === "negative" && "text-negative",
        )}
      >
        <Amount value={value} />
      </p>
      {detail ? (
        <div className="text-muted-foreground mt-1 text-xs">{detail}</div>
      ) : null}
    </div>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {children}
    </div>
  );
}

/** Coloured +/- amount for gains and losses. */
export function Delta({
  className,
  ratio,
  value,
}: {
  className?: string;
  ratio?: number | null;
  value: NumberDisplayValue | string;
}) {
  const negative =
    typeof value === "string"
      ? value.startsWith("-")
      : value.value.startsWith("-");

  return (
    <span
      className={cn(
        "num font-medium",
        negative ? "text-negative" : "text-positive",
        className,
      )}
    >
      <Amount value={value} />
      {ratio !== undefined && ratio !== null ? (
        <span className="ml-1 opacity-80">
          ({ratio >= 0 ? "+" : ""}
          {(ratio * 100).toFixed(1)}%)
        </span>
      ) : null}
    </span>
  );
}
