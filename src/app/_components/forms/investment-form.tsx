"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { errorMessage, FormFooter } from "./form-footer";
import { FormError, SegmentedField, TextField } from "./fields";
import type { FormProps, InvestmentValues } from "./types";
import { parseMoneyInput } from "@/lib/format";
import type { InvestmentType } from "@/lib/investments";
import { api, withTRPC } from "@/trpc/react";

function InvestmentForm({ id, initial, onDone }: FormProps<InvestmentValues>) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [investmentType, setInvestmentType] = useState<InvestmentType>(
    initial?.investmentType ?? "mutual_fund",
  );
  const [tickerSymbol, setTickerSymbol] = useState(initial?.tickerSymbol ?? "");
  const [sip, setSip] = useState(
    initial ? String(initial.monthlySipMinor / 100) : "",
  );
  const [error, setError] = useState<string | null>(null);
  const create = api.investments.create.useMutation();
  const update = api.investments.update.useMutation();
  const isPending = create.isPending || update.isPending;

  const monthlySipMinor =
    sip.trim() === "" ? 0 : parseMoneyInput(sip, { allowZero: true });
  const isMutualFund = investmentType === "mutual_fund";
  const isValid =
    name.trim().length > 0 &&
    tickerSymbol.trim().length > 0 &&
    monthlySipMinor !== null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValid || monthlySipMinor === null) {
      setError("Enter a name, quote identifier and SIP amount.");
      return;
    }
    setError(null);

    const values = {
      investmentType,
      monthlySipMinor,
      name: name.trim(),
      tickerSymbol: tickerSymbol.trim(),
    };
    try {
      if (id === undefined) await create.mutateAsync(values);
      else await update.mutateAsync({ id, ...values });
      router.refresh();
      onDone();
    } catch (cause) {
      setError(errorMessage(cause, "Investment could not be saved."));
    }
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit}>
      <SegmentedField
        label="Type"
        onChange={setInvestmentType}
        options={[
          { label: "Mutual fund", value: "mutual_fund" },
          { label: "Stock / ETF", value: "stock" },
        ]}
        value={investmentType}
      />
      <TextField
        autoFocus
        label="Name"
        maxLength={255}
        onChange={setName}
        placeholder={
          isMutualFund ? "UTI Nifty 50 Index Fund" : "Nippon India Nifty BeES"
        }
        required
        value={name}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          hint={
            isMutualFund
              ? "Scheme code from mfapi.in, e.g. 120716."
              : "Yahoo ticker. NSE (.NS) and BSE (.BO) are tried automatically."
          }
          label={isMutualFund ? "MFAPI scheme code" : "Yahoo Finance ticker"}
          maxLength={64}
          onChange={setTickerSymbol}
          placeholder={isMutualFund ? "120716" : "NIFTYBEES"}
          required
          value={tickerSymbol}
        />
        <TextField
          hint="Leave empty or 0 for lump-sum holdings."
          inputMode="decimal"
          label="Monthly SIP (₹)"
          min="0"
          onChange={setSip}
          placeholder="10,000"
          step="any"
          type="number"
          value={sip}
        />
      </div>
      <FormError message={error} />
      <FormFooter
        isPending={isPending}
        isValid={isValid}
        onCancel={onDone}
        submitLabel={id === undefined ? "Add investment" : "Save changes"}
      />
    </form>
  );
}

export default withTRPC(InvestmentForm);
