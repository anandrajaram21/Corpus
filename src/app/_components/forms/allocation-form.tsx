"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { errorMessage, FormFooter } from "./form-footer";
import { useFormOptions } from "./form-options";
import { FormError, SelectField, TextField } from "./fields";
import type { AllocationValues, FormProps } from "./types";
import { api, withTRPC } from "@/trpc/react";

function AllocationForm({ id, initial, onDone }: FormProps<AllocationValues>) {
  const router = useRouter();
  const { goals, investments } = useFormOptions();
  const [investmentId, setInvestmentId] = useState(
    initial ? String(initial.investmentId) : "",
  );
  const [goalId, setGoalId] = useState(initial ? String(initial.goalId) : "");
  const [percent, setPercent] = useState(
    initial ? String(Math.round(initial.percentage * 10_000) / 100) : "",
  );
  const [error, setError] = useState<string | null>(null);
  const create = api.allocations.create.useMutation();
  const update = api.allocations.update.useMutation();
  const isPending = create.isPending || update.isPending;

  const percentValue = Number(percent);
  const isValid =
    investmentId !== "" &&
    goalId !== "" &&
    percent.trim() !== "" &&
    Number.isFinite(percentValue) &&
    percentValue > 0 &&
    percentValue <= 100;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValid) {
      setError("Select an investment and goal, then enter 0-100%.");
      return;
    }
    setError(null);

    const values = {
      goalId: Number(goalId),
      investmentId: Number(investmentId),
      percentage: percentValue / 100,
    };
    try {
      if (id === undefined) await create.mutateAsync(values);
      else await update.mutateAsync({ id, ...values });
      router.refresh();
      onDone();
    } catch (cause) {
      setError(errorMessage(cause, "Allocation could not be saved."));
    }
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit}>
      <SelectField
        disabled={investments.length === 0}
        hint={investments.length === 0 ? "Add an investment first." : undefined}
        label="Investment"
        onChange={setInvestmentId}
        options={investments}
        placeholder="Select investment"
        value={investmentId}
      />
      <SelectField
        disabled={goals.length === 0}
        hint={goals.length === 0 ? "Add a goal first." : undefined}
        label="Goal"
        onChange={setGoalId}
        options={goals}
        placeholder="Select goal"
        value={goalId}
      />
      <TextField
        hint="Share of this investment's value and SIP that funds the goal."
        inputMode="decimal"
        label="Allocation (%)"
        max="100"
        min="0.01"
        onChange={setPercent}
        placeholder="70"
        required
        step="any"
        type="number"
        value={percent}
      />
      <FormError message={error} />
      <FormFooter
        isPending={isPending}
        isValid={isValid}
        onCancel={onDone}
        submitLabel={id === undefined ? "Add allocation" : "Save changes"}
      />
    </form>
  );
}

export default withTRPC(AllocationForm);
