"use client";

import { useState, type ReactNode } from "react";
import { CaretRightIcon } from "@phosphor-icons/react";

import { TableCell, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

/**
 * A table row with a disclosure toggle. Cells and details are rendered on
 * the server and passed in; only the open/closed state lives on the client.
 */
export function ExpandableRow({
  children,
  className,
  colSpan,
  details,
  label,
}: {
  children: ReactNode;
  className?: string;
  colSpan: number;
  details: ReactNode;
  label: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <TableRow className={cn(open && "bg-muted/40", className)}>
        <TableCell className="w-10 pr-0">
          <button
            aria-expanded={open}
            aria-label={`${open ? "Hide" : "Show"} details for ${label}`}
            className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-7 items-center justify-center rounded-md"
            onClick={() => setOpen((value) => !value)}
            type="button"
          >
            <CaretRightIcon
              className={cn(
                "size-3.5 transition-transform",
                open && "rotate-90",
              )}
              weight="bold"
            />
          </button>
        </TableCell>
        {children}
      </TableRow>
      {open ? (
        <TableRow className="bg-muted/25 hover:bg-muted/25">
          <TableCell className="px-4 py-4 whitespace-normal" colSpan={colSpan}>
            {details}
          </TableCell>
        </TableRow>
      ) : null}
    </>
  );
}
