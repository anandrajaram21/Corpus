"use client";

import dynamic from "next/dynamic";
import { useState, type ComponentType } from "react";
import { PencilSimpleIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";

import type {
  AllocationValues,
  FormProps,
  GoalValues,
  InvestmentValues,
  TransactionValues,
} from "./types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

type EntityValues = {
  allocation: AllocationValues;
  goal: GoalValues;
  investment: InvestmentValues;
  transaction: TransactionValues;
};

export type EntityKind = keyof EntityValues;

function FormSkeleton() {
  return (
    <div className="grid gap-4">
      <Skeleton className="h-9" />
      <Skeleton className="h-9" />
      <Skeleton className="h-9" />
      <Skeleton className="ml-auto h-9 w-32" />
    </div>
  );
}

// Forms (and their tRPC mutation code) load only when a dialog opens.
const forms: { [K in EntityKind]: ComponentType<FormProps<EntityValues[K]>> } =
  {
    allocation: dynamic(() => import("./allocation-form"), {
      loading: FormSkeleton,
    }),
    goal: dynamic(() => import("./goal-form"), { loading: FormSkeleton }),
    investment: dynamic(() => import("./investment-form"), {
      loading: FormSkeleton,
    }),
    transaction: dynamic(() => import("./transaction-form"), {
      loading: FormSkeleton,
    }),
  };

const DeleteConfirm = dynamic(() => import("./delete-confirm"), {
  loading: FormSkeleton,
});

const copy: Record<
  EntityKind,
  { add: string; addDescription: string; edit: string; noun: string }
> = {
  allocation: {
    add: "Add allocation",
    addDescription: "Map part of an investment to a goal.",
    edit: "Edit allocation",
    noun: "allocation",
  },
  goal: {
    add: "Add goal",
    addDescription:
      "A target amount in today's money and the year you need it.",
    edit: "Edit goal",
    noun: "goal",
  },
  investment: {
    add: "Add investment",
    addDescription: "A mutual fund, stock or ETF you hold or invest in.",
    edit: "Edit investment",
    noun: "investment",
  },
  transaction: {
    add: "Add transaction",
    addDescription:
      "Record a buy or sell. Units are calculated from amount and NAV.",
    edit: "Edit transaction",
    noun: "transaction",
  },
};

export function CreateButton({
  kind,
  size,
  variant,
}: {
  kind: EntityKind;
  size?: "default" | "sm";
  variant?: "default" | "outline";
}) {
  const [open, setOpen] = useState(false);
  const Form = forms[kind] as ComponentType<FormProps<unknown>>;

  return (
    <>
      <Button onClick={() => setOpen(true)} size={size} variant={variant}>
        <PlusIcon weight="bold" />
        {copy[kind].add}
      </Button>
      <Dialog onOpenChange={setOpen} open={open}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{copy[kind].add}</DialogTitle>
            <DialogDescription>{copy[kind].addDescription}</DialogDescription>
          </DialogHeader>
          {open ? <Form onDone={() => setOpen(false)} /> : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

export function RowActions<K extends EntityKind>({
  id,
  kind,
  label,
  values,
}: {
  id: number;
  kind: K;
  /** Human name of the row, used in accessible labels and the confirm text. */
  label: string;
  values: EntityValues[K];
}) {
  const [mode, setMode] = useState<"edit" | "delete" | null>(null);
  const Form: ComponentType<FormProps<EntityValues[K]>> = forms[kind];
  const close = () => setMode(null);

  return (
    <div className="flex justify-end">
      <button
        aria-label={`Edit ${label}`}
        className="row-action"
        onClick={() => setMode("edit")}
        title="Edit"
        type="button"
      >
        <PencilSimpleIcon />
      </button>
      <button
        aria-label={`Delete ${label}`}
        className="row-action hover:text-destructive"
        onClick={() => setMode("delete")}
        title="Delete"
        type="button"
      >
        <TrashIcon />
      </button>
      <Dialog onOpenChange={(open) => !open && close()} open={mode !== null}>
        <DialogContent>
          {mode === "edit" ? (
            <>
              <DialogHeader>
                <DialogTitle>{copy[kind].edit}</DialogTitle>
                <DialogDescription>{label}</DialogDescription>
              </DialogHeader>
              <Form id={id} initial={values} onDone={close} />
            </>
          ) : mode === "delete" ? (
            <>
              <DialogHeader>
                <DialogTitle>Delete {copy[kind].noun}?</DialogTitle>
                <DialogDescription>
                  {deleteDescription(kind, label)}
                </DialogDescription>
              </DialogHeader>
              <DeleteConfirm id={id} kind={kind} onDone={close} />
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function deleteDescription(kind: EntityKind, label: string) {
  if (kind === "investment") {
    return `${label} and all of its transactions and allocations will be permanently deleted.`;
  }
  if (kind === "goal") {
    return `${label} and its allocations will be permanently deleted.`;
  }
  return `${label} will be permanently deleted.`;
}
