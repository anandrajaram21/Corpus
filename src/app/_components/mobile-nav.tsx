"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { ListIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const CloseMobileNavContext = createContext<(() => void) | undefined>(
  undefined,
);

/** Lets nav links close the drawer after navigating. */
export function useCloseMobileNav() {
  return useContext(CloseMobileNavContext);
}

export function MobileNav({
  brand,
  children,
  footer,
}: {
  brand: ReactNode;
  children: ReactNode;
  footer: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet onOpenChange={setOpen} open={open}>
      <SheetTrigger asChild>
        <Button aria-label="Open navigation" size="icon-sm" variant="ghost">
          <ListIcon className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent className="w-72 gap-0 p-0" side="left">
        <SheetHeader className="border-b px-4 py-3">
          <SheetTitle asChild>
            <div>{brand}</div>
          </SheetTitle>
          <SheetDescription className="sr-only">Navigation</SheetDescription>
        </SheetHeader>
        <CloseMobileNavContext.Provider value={() => setOpen(false)}>
          <div className="flex-1 overflow-y-auto p-3">{children}</div>
        </CloseMobileNavContext.Provider>
        <div className="border-t p-3">{footer}</div>
      </SheetContent>
    </Sheet>
  );
}
