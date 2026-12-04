"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { useCloseMobileNav } from "@/app/_components/mobile-nav";
import { cn } from "@/lib/utils";

/** Only the active-state check runs on the client; icons render on the server. */
export function NavLink({
  children,
  href,
}: {
  children: ReactNode;
  href: string;
}) {
  const pathname = usePathname();
  const closeMobileNav = useCloseMobileNav();
  const active = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={cn(
        "group/nav flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors [&_svg]:size-[18px]",
        active
          ? "bg-sidebar-accent text-sidebar-accent-foreground [&_svg]:text-primary"
          : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
      )}
      href={href}
      onClick={closeMobileNav}
    >
      {children}
    </Link>
  );
}
