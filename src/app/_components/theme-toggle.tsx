import { MoonIcon, SunIcon } from "@phosphor-icons/react/ssr";

import { ThemeToggleButton } from "@/app/_components/theme-toggle-button";

/**
 * Stateless: both icons are server-rendered and CSS shows the one matching
 * the `dark` class, so there is no hydration flash and no icon JS.
 */
export function ThemeToggle({ className }: { className?: string }) {
  return (
    <ThemeToggleButton className={className}>
      <SunIcon className="size-[18px] dark:hidden" />
      <MoonIcon className="hidden size-[18px] dark:block" />
    </ThemeToggleButton>
  );
}
