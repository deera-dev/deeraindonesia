import { PageHeader } from "@deera/shared/components/aurum";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import GroupChips from "./GroupChips";

const TABS = [
  { key: "target", to: "/stok/cocokkan", label: "Target produksi" },
  { key: "kelebihan", to: "/stok/cocokkan/massal", label: "Stok kelebihan" },
] as const;

export default function CocokkanStokHeader({
  active,
  action,
}: {
  active: (typeof TABS)[number]["key"];
  action?: ReactNode;
}) {
  return (
    <>
      <PageHeader title="Cocokkan Stok" action={action} />
      <GroupChips />
      <nav
        aria-label="Bagian Cocokkan Stok"
        className="flex border-b border-aurum-border bg-aurum-bg lg:px-4"
      >
        {TABS.map((t) => (
          <Link
            key={t.key}
            to={t.to}
            aria-current={t.key === active ? "page" : undefined}
            className={`flex-1 lg:flex-none lg:px-5 min-h-11 flex items-center justify-center px-3 font-body text-sm border-b-2 ${
              t.key === active
                ? "border-aurum-accent text-aurum-accent font-semibold"
                : "border-transparent text-aurum-text-muted hover:text-aurum-text"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
