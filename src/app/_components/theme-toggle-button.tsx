"use client";

import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { THEME_STORAGE_KEY } from "@/config/site";

function toggleTheme() {
  const next = document.documentElement.classList.contains("dark")
    ? "light"
    : "dark";
  document.documentElement.classList.toggle("dark", next === "dark");
  document.documentElement.style.colorScheme = next;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Storage can be unavailable (private mode); the toggle still works.
  }
}

export function ThemeToggleButton({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <Button
      aria-label="Toggle dark mode"
      className={className}
      onClick={toggleTheme}
      size="icon-sm"
      title="Toggle dark mode"
      type="button"
      variant="ghost"
    >
      {children}
    </Button>
  );
}
