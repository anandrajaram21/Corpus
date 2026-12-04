"use client";

import { useId, type ReactNode } from "react";
import { CaretDownIcon } from "@phosphor-icons/react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function Field({
  children,
  hint,
  label,
}: {
  children: (id: string) => ReactNode;
  hint?: ReactNode;
  label: string;
}) {
  const id = useId();

  return (
    <div className="grid gap-1.5">
      <label className="text-sm font-medium" htmlFor={id}>
        {label}
      </label>
      {children(id)}
      {hint ? <p className="text-muted-foreground text-xs">{hint}</p> : null}
    </div>
  );
}

export function TextField({
  hint,
  label,
  onChange,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "onChange" | "id"> & {
  hint?: ReactNode;
  label: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field hint={hint} label={label}>
      {(id) => (
        <Input
          id={id}
          onChange={(event) => onChange(event.target.value)}
          {...props}
        />
      )}
    </Field>
  );
}

export function SelectField({
  disabled,
  hint,
  label,
  onChange,
  options,
  placeholder,
  value,
}: {
  disabled?: boolean;
  hint?: ReactNode;
  label: string;
  onChange: (value: string) => void;
  options: { label: string; value: string }[];
  placeholder: string;
  value: string;
}) {
  return (
    <Field hint={hint} label={label}>
      {(id) => (
        <div className="relative">
          <select
            className={cn(
              "border-input bg-background h-9 w-full appearance-none rounded-md border px-3 pr-9 text-base shadow-xs outline-none md:text-sm",
              "focus-visible:border-ring focus-visible:ring-ring/40 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50",
              "dark:bg-input/30",
            )}
            disabled={disabled}
            id={id}
            onChange={(event) => onChange(event.target.value)}
            required
            value={value}
          >
            <option disabled value="">
              {placeholder}
            </option>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <CaretDownIcon
            aria-hidden="true"
            className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
          />
        </div>
      )}
    </Field>
  );
}

/** Segmented control for small enums (buy/sell, stock/mutual fund). */
export function SegmentedField<T extends string>({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: T) => void;
  options: { label: string; value: T }[];
  value: T;
}) {
  return (
    <div className="grid gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <div
        aria-label={label}
        className="bg-muted grid h-9 grid-flow-col gap-1 rounded-md p-1"
        role="radiogroup"
      >
        {options.map((option) => (
          <button
            aria-checked={value === option.value}
            className={cn(
              "rounded-sm text-sm font-medium transition-colors",
              value === option.value
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
            key={option.value}
            onClick={() => onChange(option.value)}
            role="radio"
            type="button"
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;

  return (
    <p
      className="bg-destructive/10 text-destructive rounded-md px-3 py-2 text-sm"
      role="alert"
    >
      {message}
    </p>
  );
}
