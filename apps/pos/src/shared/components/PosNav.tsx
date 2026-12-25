import { Link } from "@tanstack/react-router";
import { ChartColumn, type LucideIcon, ReceiptText, Store, Users } from "lucide-react";

interface NavItem {
  to: "/" | "/penjualan" | "/pelanggan" | "/laporan";
  label: string;
  icon: LucideIcon;
  exact: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "Kasir", icon: Store, exact: true },
  { to: "/penjualan", label: "Penjualan", icon: ReceiptText, exact: false },
  { to: "/pelanggan", label: "Pelanggan", icon: Users, exact: false },
  { to: "/laporan", label: "Laporan", icon: ChartColumn, exact: false },
];

export function PosBottomNav() {
  return (
    <div className="flex">
      {NAV_ITEMS.map(({ to, label, icon: Icon, exact }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact }}
          className="relative flex-1 min-h-[56px] flex flex-col items-center justify-center gap-1 py-2 transition"
          activeProps={{ className: "text-aurum-accent", "aria-current": "page" }}
          inactiveProps={{ className: "text-aurum-text-muted hover:text-aurum-text" }}
        >
          {({ isActive }) => (
            <>
              <Icon size={22} strokeWidth={1.8} aria-hidden="true" />
              <span className="text-xs font-semibold leading-none">{label}</span>
              {isActive && <span className="absolute top-0 w-10 h-0.5 bg-aurum-accent" />}
            </>
          )}
        </Link>
      ))}
    </div>
  );
}

export function PosSidebar() {
  return (
    <div className="flex flex-col gap-1 p-3">
      <p className="px-3 pt-2 pb-4 font-display text-2xl text-aurum-accent">Deera POS</p>
      {NAV_ITEMS.map(({ to, label, icon: Icon, exact }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact }}
          className="flex items-center gap-3 min-h-[44px] px-3 rounded-lg font-body text-sm font-semibold transition"
          activeProps={{
            className: "bg-aurum-accent-soft text-aurum-accent",
            "aria-current": "page",
          }}
          inactiveProps={{
            className: "text-aurum-text-muted hover:bg-aurum-surface-raised hover:text-aurum-text",
          }}
        >
          <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
          {label}
        </Link>
      ))}
    </div>
  );
}
