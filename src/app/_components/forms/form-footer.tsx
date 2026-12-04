"use client";

import { Button } from "@/components/ui/button";

export function FormFooter({
  isPending,
  isValid,
  onCancel,
  submitLabel,
}: {
  isPending: boolean;
  isValid: boolean;
  onCancel: () => void;
  submitLabel: string;
}) {
  return (
    <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
      <Button
        disabled={isPending}
        onClick={onCancel}
        type="button"
        variant="outline"
      >
        Cancel
      </Button>
      <Button disabled={!isValid || isPending} type="submit">
        {isPending ? "Saving..." : submitLabel}
      </Button>
    </div>
  );
}

export function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}
