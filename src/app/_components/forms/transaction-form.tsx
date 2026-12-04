"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { errorMessage, FormFooter } from "./form-footer";
import { useFormOptions } from "./form-options";
import { FormError, SegmentedField, SelectField, TextField } from "./fields";
import type { FormProps, TransactionValues } from "./types";
import {
  parseDateInputValue,
  parseMoneyInput,
  toDateInputValue,
} from "@/lib/format";
import { api, withTRPC } from "@/trpc/react";

function TransactionForm({
  id,
  initial,
  onDone,
}: FormProps<TransactionValues>) {
  const router = useRouter();
  const { investments } = useFormOptions();
  const [investmentId, setInvestmentId] = useState(
    initial ? String(initial.investmentId) : "",
  );
  const [date, setDate] = useState(
    initial?.transactionDate ?? toDateInputValue(new Date()),
  );
  const [type, setType] = useState<"buy" | "sell">(initial?.type ?? "buy");
  const [amount, setAmount] = useState(
    initial ? String(initial.amountMinor / 100) : "",
  );
  const [nav, setNav] = useState(initial ? String(initial.nav) : "");
  const [units, setUnits] = useState(initial ? String(initial.units) : "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const create = api.transactions.create.useMutation();
  const update = api.transactions.update.useMutation();
  const isPending = create.isPending || update.isPending;

  const amountMinor = parseMoneyInput(amount);
  const navValue = positiveNumber(nav);
  const unitsValue = positiveNumber(units);
  const transactionDate = parseDateInputValue(date);
  const isValid =
    investmentId !== "" &&
    transactionDate !== null &&
    amountMinor !== null &&
    navValue !== null &&
    unitsValue !== null;

  // Units follow amount / NAV; the field stays editable for exact broker units.
  function recalculateUnits(nextAmount: string, nextNav: string) {
    const parsedAmount = parseMoneyInput(nextAmount);
    const parsedNav = positiveNumber(nextNav);
    setUnits(
      parsedAmount !== null && parsedNav !== null
        ? formatPlain(parsedAmount / 100 / parsedNav, 4)
        : "",
    );
  }

  function selectInvestment(value: string) {
    setInvestmentId(value);
    const option = investments.find((item) => item.value === value);
    if (option?.currentNav && id === undefined) {
      const nextNav = formatPlain(option.currentNav, 4);
      setNav(nextNav);
      recalculateUnits(amount, nextNav);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !isValid ||
      transactionDate === null ||
      amountMinor === null ||
      navValue === null ||
      unitsValue === null
    ) {
      setError("Enter investment, date, amount, NAV and units.");
      return;
    }
    setError(null);

    const values = {
      amountMinor,
      investmentId: Number(investmentId),
      nav: navValue,
      notes: notes.trim() || null,
      transactionDate,
      type,
      units: unitsValue,
    };
    try {
      if (id === undefined) await create.mutateAsync(values);
      else await update.mutateAsync({ id, ...values });
      router.refresh();
      onDone();
    } catch (cause) {
      setError(errorMessage(cause, "Transaction could not be saved."));
    }
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit}>
      <SelectField
        disabled={investments.length === 0}
        hint={investments.length === 0 ? "Add an investment first." : undefined}
        label="Investment"
        onChange={selectInvestment}
        options={investments}
        placeholder="Select investment"
        value={investmentId}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SegmentedField
          label="Type"
          onChange={setType}
          options={[
            { label: "Buy", value: "buy" },
            { label: "Sell", value: "sell" },
          ]}
          value={type}
        />
        <TextField
          label="Date"
          max={toDateInputValue(new Date())}
          onChange={setDate}
          required
          type="date"
          value={date}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField
          inputMode="decimal"
          label="Amount (₹)"
          min="0.01"
          onChange={(value) => {
            setAmount(value);
            recalculateUnits(value, nav);
          }}
          placeholder="10,000"
          required
          step="any"
          type="number"
          value={amount}
        />
        <TextField
          inputMode="decimal"
          label="NAV / price"
          min="0.0001"
          onChange={(value) => {
            setNav(value);
            recalculateUnits(amount, value);
          }}
          placeholder="180.85"
          required
          step="any"
          type="number"
          value={nav}
        />
        <TextField
          hint="Calculated from amount / NAV."
          inputMode="decimal"
          label="Units"
          min="0.000001"
          onChange={setUnits}
          placeholder="55.296"
          required
          step="any"
          type="number"
          value={units}
        />
      </div>
      <div className="grid gap-1.5">
        <label className="text-sm font-medium" htmlFor="transaction-notes">
          Notes{" "}
          <span className="text-muted-foreground font-normal">(optional)</span>
        </label>
        <textarea
          className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/40 dark:bg-input/30 min-h-20 w-full resize-y rounded-md border px-3 py-2 text-base shadow-xs outline-none focus-visible:ring-[3px] md:text-sm"
          id="transaction-notes"
          maxLength={1024}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Monthly SIP"
          value={notes}
        />
      </div>
      <FormError message={error} />
      <FormFooter
        isPending={isPending}
        isValid={isValid}
        onCancel={onDone}
        submitLabel={id === undefined ? "Add transaction" : "Save changes"}
      />
    </form>
  );
}

function positiveNumber(value: string) {
  if (value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function formatPlain(value: number, maximumFractionDigits: number) {
  return value.toLocaleString("en-US", {
    maximumFractionDigits,
    useGrouping: false,
  });
}

export default withTRPC(TransactionForm);
