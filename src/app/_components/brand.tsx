import Link from "next/link";

import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-lg text-base font-semibold",
        className,
      )}
    >
      ₹
    </span>
  );
}

export function Brand({
  className,
  href = "/",
}: {
  className?: string;
  href?: string;
}) {
  return (
    <Link
      className={cn("flex items-center gap-2.5 font-semibold", className)}
      href={href}
    >
      <BrandMark />
      <span className="text-base tracking-tight">{siteConfig.name}</span>
    </Link>
  );
}
