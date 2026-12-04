import { isNumberDisplayValue, type NumberDisplayValue } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Renders a compact number (₹4.2L) with the exact value (₹4,21,350.50) as a
 * native tooltip. Native tooltips are never clipped by scrolling tables and
 * need no client JavaScript, so this works in server components.
 */
export function Amount({
  className,
  value,
}: {
  className?: string;
  value: NumberDisplayValue | string;
}) {
  if (!isNumberDisplayValue(value) || value.full === value.value) {
    return (
      <span className={cn("num", className)}>
        {isNumberDisplayValue(value) ? value.value : value}
      </span>
    );
  }

  return (
    <span className={cn("num amount-tip", className)} title={value.full}>
      {value.value}
    </span>
  );
}
