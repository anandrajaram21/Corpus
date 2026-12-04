import type * as React from "react";

import { cn } from "@/lib/utils";

/*
 * Cell, header and row styles are applied once on <table> through
 * descendant selectors instead of being repeated on every cell. Large
 * tables (hundreds of transactions) render noticeably smaller HTML and RSC
 * payloads this way.
 */
const tableStyles = [
  "w-full caption-bottom text-sm",
  // :where() keeps specificity at zero so classes on a cell still win.
  "[:where(&)_th]:h-10 [:where(&)_th]:px-3 [:where(&)_th]:text-left [:where(&)_th]:align-middle [:where(&)_th]:text-xs [:where(&)_th]:font-medium [:where(&)_th]:tracking-wide [:where(&)_th]:whitespace-nowrap [:where(&)_th]:text-muted-foreground [:where(&)_th]:uppercase",
  "[:where(&)_td]:px-3 [:where(&)_td]:py-3 [:where(&)_td]:align-middle [:where(&)_td]:whitespace-nowrap",
  "[:where(&)_tr]:border-b [:where(&)_tbody_tr]:transition-colors [:where(&)_tbody_tr:hover]:bg-muted/40 [:where(&)_tbody_tr:last-child]:border-0",
  "[:where(&)_tfoot]:border-t [:where(&)_tfoot]:bg-muted/40 [:where(&)_tfoot]:font-medium [:where(&)_tfoot_tr]:border-0",
].join(" ");

function Table({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <div className="relative w-full overflow-x-auto">
      <table className={cn(tableStyles, className)} {...props} />
    </div>
  );
}

function TableHeader(props: React.ComponentProps<"thead">) {
  return <thead {...props} />;
}

function TableBody(props: React.ComponentProps<"tbody">) {
  return <tbody {...props} />;
}

function TableFooter(props: React.ComponentProps<"tfoot">) {
  return <tfoot {...props} />;
}

function TableRow(props: React.ComponentProps<"tr">) {
  return <tr {...props} />;
}

function TableHead(props: React.ComponentProps<"th">) {
  return <th {...props} />;
}

function TableCell(props: React.ComponentProps<"td">) {
  return <td {...props} />;
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      className={cn("text-muted-foreground mt-4 text-sm", className)}
      {...props}
    />
  );
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
};
