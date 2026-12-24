import { Link, useLocation } from "@tanstack/react-router";
import { NAV_ITEMS } from "./FinanceBottomNav";

export default function FinanceSidebar() {
  const { pathname } = useLocation();

  function isActive(to: string, exact: boolean) {
    if (exact) return pathname === to;
    return pathname === to || pathname.startsWith(to + "/");
  }

  return (
    <aside className="hidden md:flex md:flex-col md:w-56 md:shrink-0 md:sticky md:top-0 md:h-screen bg-aurum-surface border-r-2 border-aurum-border">
      <div className="px-6 py-6 border-b border-aurum-border">
        <h1 className="font-display text-aurum-accent text-2xl leading-none">FINANCE</h1>
        <p className="mt-1 font-body text-[10px] tracking-[0.2em] text-aurum-text-muted uppercase">
          Deera Indonesia
        </p>
      </div>
      <nav className="flex-1 overflow-y-auto py-3">
        {NAV_ITEMS.map(({ to, exact, label, Icon }) => {
          const active = isActive(to, exact);
          return (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-3 mx-3 mb-1 px-3 py-2.5 rounded transition-colors ${
                active
                  ? "bg-aurum-accent-soft text-aurum-accent"
                  : "text-aurum-text hover:bg-aurum-surface-raised hover:text-aurum-text"
              }`}
            >
              <Icon active={active} />
              <span className="font-body text-sm tracking-[0.02em]">{label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
