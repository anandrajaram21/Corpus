"use client";

import { createContext, useContext, type ReactNode } from "react";

export type SelectOption = { label: string; value: string };
export type InvestmentOption = SelectOption & { currentNav: number | null };

export type FormOptions = {
  goals: SelectOption[];
  investments: InvestmentOption[];
};

const FormOptionsContext = createContext<FormOptions>({
  goals: [],
  investments: [],
});

/**
 * Supplies goal/investment option lists once per page instead of embedding
 * them in every table row (which bloated the RSC payload).
 */
export function FormOptionsProvider({
  children,
  options,
}: {
  children: ReactNode;
  options: FormOptions;
}) {
  return (
    <FormOptionsContext.Provider value={options}>
      {children}
    </FormOptionsContext.Provider>
  );
}

export function useFormOptions() {
  return useContext(FormOptionsContext);
}
