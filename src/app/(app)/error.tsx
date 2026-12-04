"use client";

import { WarningCircleIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="bg-card flex flex-col items-center gap-4 rounded-xl border px-6 py-16 text-center">
      <WarningCircleIcon className="text-destructive size-10" />
      <div className="space-y-1">
        <h1 className="text-lg font-semibold">Something went wrong</h1>
        <p className="text-muted-foreground max-w-md text-sm">
          This page could not be loaded. Your data is safe; try again in a
          moment.
          {error.digest ? (
            <span className="mt-1 block font-mono text-xs">
              Ref: {error.digest}
            </span>
          ) : null}
        </p>
      </div>
      <Button onClick={reset} variant="outline">
        Try again
      </Button>
    </div>
  );
}
