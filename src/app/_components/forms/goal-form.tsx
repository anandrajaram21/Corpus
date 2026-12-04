"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { errorMessage, FormFooter } from "./form-footer";
import { FormError, TextField } from "./fields";
import type { FormProps, GoalValues } from "./types";
import { parseMoneyInput } from "@/lib/format";
import { api, withTRPC } from "@/trpc/react";

function GoalForm({ id, initial, onDone }: FormProps<GoalValues>) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [amount, setAmount] = useState(
    initial ? String(initial.targetAmountMinor / 100) : "",
  );
  const [year, setYear] = useState(initial ? String(initial.targetYear) : "");
  const [error, setError] = useState<string | null>(null);
  const create = api.goals.create.useMutation();
  const update = api.goals.update.useMutation();
  const isPending = create.isPending || update.isPending;

  const targetAmountMinor = parseMoneyInput(amount);
  const targetYear = Number(year);
  const isValid =
    name.trim().length > 0 &&
    targetAmountMinor !== null &&
    Number.isInteger(targetYear) &&
    targetYear >= 1900 &&
    targetYear <= 2200;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValid || targetAmountMinor === null) {
      setError("Enter a name, target amount and target year.");
      return;
    }
    setError(null);

    const values = { name: name.trim(), targetAmountMinor, targetYear };
    try {
      if (id === undefined) await create.mutateAsync(values);
      else await update.mutateAsync({ id, ...values });
      router.refresh();
      onDone();
    } catch (cause) {
      setError(errorMessage(cause, "Goal could not be saved."));
    }
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit}>
      <TextField
        autoFocus
        label="Goal name"
        maxLength={255}
        onChange={setName}
        placeholder="Retirement"
        required
        value={name}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          hint="In today's money. Inflation is applied from Assumptions."
          inputMode="decimal"
          label="Target amount (₹)"
          min="1"
          onChange={setAmount}
          placeholder="50,00,000"
          required
          step="any"
          type="number"
          value={amount}
        />
        <TextField
          inputMode="numeric"
          label="Target year"
          max="2200"
          min="1900"
          onChange={setYear}
          placeholder={String(new Date().getFullYear() + 10)}
          required
          step="1"
          type="number"
          value={year}
        />
      </div>
      <FormError message={error} />
      <FormFooter
        isPending={isPending}
        isValid={isValid}
        onCancel={onDone}
        submitLabel={id === undefined ? "Add goal" : "Save changes"}
      />
    </form>
  );
}

export default withTRPC(GoalForm);
