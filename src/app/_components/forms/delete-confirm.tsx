"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { errorMessage } from "./form-footer";
import { FormError } from "./fields";
import type { EntityKind } from "./entity-dialogs";
import { Button } from "@/components/ui/button";
import { api, withTRPC } from "@/trpc/react";

function DeleteConfirm({
  id,
  kind,
  onDone,
}: {
  id: number;
  kind: EntityKind;
  onDone: () => void;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const mutations = {
    allocation: api.allocations.delete.useMutation(),
    goal: api.goals.delete.useMutation(),
    investment: api.investments.delete.useMutation(),
    transaction: api.transactions.delete.useMutation(),
  };
  const mutation = mutations[kind];

  async function confirm() {
    setError(null);
    try {
      await mutation.mutateAsync({ id });
      router.refresh();
      onDone();
    } catch (cause) {
      setError(errorMessage(cause, "Delete failed."));
    }
  }

  return (
    <div className="grid gap-4">
      <FormError message={error} />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          disabled={mutation.isPending}
          onClick={onDone}
          type="button"
          variant="outline"
        >
          Cancel
        </Button>
        <Button
          autoFocus
          disabled={mutation.isPending}
          onClick={confirm}
          type="button"
          variant="destructive"
        >
          {mutation.isPending ? "Deleting..." : "Delete"}
        </Button>
      </div>
    </div>
  );
}

export default withTRPC(DeleteConfirm);
