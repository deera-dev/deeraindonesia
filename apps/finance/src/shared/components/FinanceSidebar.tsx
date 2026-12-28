import { SearchField } from "@deera/shared/components/search";
import { Link } from "@tanstack/react-router";
import { NAV_ITEMS, useIsNavActive } from "./FinanceBottomNav";

export default function FinanceSidebar() {
  const isActive = useIsNavActive();

  return (
    <>
      <div className="px-6 py-6 border-b border-aurum-border">
        <p className="font-display text-aurum-accent text-2xl leading-none">Finance</p>
        <p className="mt-1 font-body text-xs text-aurum-text-muted">Deera Indonesia</p>
      </div>
      <SearchField className="mx-3 mt-3" />
      <nav className="flex-1 py-3" aria-label="Menu Finance">
        {NAV_ITEMS.map(({ to, exact, label, Icon }) => {
          const active = isActive(to, exact);
          return (
            <Link
              key={to}
              to={to}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 mx-3 mb-1 px-3 py-2.5 rounded-lg transition-colors ${
                active
                  ? "bg-aurum-accent-soft text-aurum-accent"
                  : "text-aurum-text hover:bg-aurum-surface-raised"
              }`}
            >
              <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
              <span className="font-body text-sm font-semibold">{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
