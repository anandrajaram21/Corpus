"use client";

import { MoonIcon, SunIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";

const storageKey = "finmaxxing-theme";

function toggleTheme() {
  const nextTheme = document.documentElement.classList.contains("dark")
    ? "light"
    : "dark";
  document.documentElement.classList.toggle("dark", nextTheme === "dark");
  document.documentElement.style.colorScheme = nextTheme;
  try {
    window.localStorage.setItem(storageKey, nextTheme);
  } catch {
    // Storage can be unavailable (private mode); the toggle still works.
  }
}

export function ThemeToggle() {
  return (
    <Button
      aria-label="Toggle color theme"
      onClick={toggleTheme}
      title="Toggle color theme"
      type="button"
      variant="outline"
    >
      <SunIcon className="size-4 dark:hidden" weight="bold" />
      <MoonIcon className="hidden size-4 dark:block" weight="bold" />
      <span className="dark:hidden">Light</span>
      <span className="hidden dark:inline">Dark</span>
    </Button>
  );
}
