import {
  ArrowsSplitIcon,
  BookOpenTextIcon,
  ChartLineUpIcon,
  ReceiptIcon,
  SlidersHorizontalIcon,
  SquaresFourIcon,
  TargetIcon,
} from "@phosphor-icons/react/ssr";

import { NavLink } from "@/app/_components/nav-link";

const groups = [
  {
    items: [
      { href: "/dashboard", icon: SquaresFourIcon, label: "Dashboard" },
      { href: "/investments", icon: ChartLineUpIcon, label: "Investments" },
      { href: "/transactions", icon: ReceiptIcon, label: "Transactions" },
      { href: "/goals", icon: TargetIcon, label: "Goals" },
      { href: "/allocations", icon: ArrowsSplitIcon, label: "Allocations" },
    ],
    label: null,
  },
  {
    items: [
      {
        href: "/assumptions",
        icon: SlidersHorizontalIcon,
        label: "Assumptions",
      },
      { href: "/instructions", icon: BookOpenTextIcon, label: "Guide" },
    ],
    label: "Planning",
  },
];

export function NavLinks() {
  return (
    <nav aria-label="Main" className="grid gap-6">
      {groups.map((group) => (
        <div className="grid gap-0.5" key={group.label ?? "main"}>
          {group.label ? (
            <p className="text-muted-foreground px-3 pb-1 text-xs font-medium">
              {group.label}
            </p>
          ) : null}
          {group.items.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink href={item.href} key={item.href}>
                <Icon />
                {item.label}
              </NavLink>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
