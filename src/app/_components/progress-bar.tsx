import { cn } from "@/lib/utils";

export function ProgressBar({
  className,
  indicatorClassName,
  label,
  value,
}: {
  className?: string;
  indicatorClassName?: string;
  label?: string;
  /** 0..1 */
  value: number;
}) {
  const percent = Math.round(Math.min(Math.max(value, 0), 1) * 100);

  return (
    <div
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={percent}
      className={cn(
        "bg-muted h-2 w-full overflow-hidden rounded-full",
        className,
      )}
      role="progressbar"
    >
      <div
        className={cn("bg-primary h-full rounded-full", indicatorClassName)}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
