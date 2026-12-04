import type { ReactNode } from "react";

import { AuthAction } from "@/app/_components/auth-action";
import { Brand } from "@/app/_components/brand";
import { DataBackupActions } from "@/app/_components/data-backup-actions";
import { MobileNav } from "@/app/_components/mobile-nav";
import { NavLinks } from "@/app/_components/nav-links";
import { ThemeToggle } from "@/app/_components/theme-toggle";

type ShellUser = { email: string; image?: string | null; name?: string | null };

/**
 * Persistent app chrome. Lives in the (app) layout, so it is rendered once
 * and kept across client-side navigations.
 */
export function AppShell({
  children,
  user,
}: {
  children: ReactNode;
  user: ShellUser;
}) {
  const footer = <SidebarFooter user={user} />;

  return (
    <div className="bg-background min-h-dvh">
      <aside className="bg-sidebar fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r lg:flex">
        <div className="flex h-16 items-center justify-between px-5">
          <Brand href="/dashboard" />
          <ThemeToggle />
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-2">
          <NavLinks />
        </div>
        <div className="border-t p-3">{footer}</div>
      </aside>

      <header className="bg-background/85 sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b px-4 backdrop-blur lg:hidden">
        <div className="flex items-center gap-1">
          <MobileNav brand={<Brand href="/dashboard" />} footer={footer}>
            <NavLinks />
          </MobileNav>
          <Brand href="/dashboard" />
        </div>
        <ThemeToggle />
      </header>

      <main className="lg:pl-64">
        <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
          {children}
        </div>
      </main>
    </div>
  );
}

function SidebarFooter({ user }: { user: ShellUser }) {
  const initial = (user.name ?? user.email).trim().charAt(0).toUpperCase();

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 px-1">
        <span className="bg-accent text-accent-foreground flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold">
          {initial}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            {user.name ?? "Signed in"}
          </p>
          <p className="text-muted-foreground truncate text-xs">{user.email}</p>
        </div>
      </div>
      <DataBackupActions />
      <AuthAction className="w-full justify-start" signedIn />
    </div>
  );
}
