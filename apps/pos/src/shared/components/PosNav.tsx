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
    <div className="flex w-full gap-0.5">
      {NAV_ITEMS.map(({ to, label, icon: Icon, exact }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact }}
          className="aurum-dock__item"
          activeProps={{ "aria-current": "page" }}
        >
          <Icon size={20} strokeWidth={2} aria-hidden="true" />
          <span className="aurum-dock__label">{label}</span>
        </Link>
      ))}
    </div>
  );
}

/** Slim rail on tablets, so the product list keeps its width; full menu from 1280px. */
export function PosSidebar() {
  return (
    <aside className="hidden md:flex flex-col gap-1 w-20 xl:w-64 shrink-0 h-[100dvh] sticky top-0 overflow-y-auto p-2 xl:p-3 border-r border-aurum-border bg-aurum-surface">
      <p className="pt-2 pb-3 xl:px-3 xl:pb-4 text-center xl:text-left font-display text-lg xl:text-2xl font-extrabold text-aurum-text">
        Deera<span className="hidden xl:inline"> POS</span>
      </p>
      {NAV_ITEMS.map(({ to, label, icon: Icon, exact }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact }}
          className="flex flex-col xl:flex-row items-center justify-center xl:justify-start gap-1 xl:gap-3 min-h-14 xl:min-h-11 xl:px-3 rounded-2xl font-body text-xs xl:text-sm font-bold transition"
          activeProps={{
            className: "bg-aurum-lime text-aurum-on-tile",
            "aria-current": "page",
          }}
          inactiveProps={{
            className: "text-aurum-text-muted hover:bg-aurum-surface-raised hover:text-aurum-text",
          }}
        >
          <Icon size={20} strokeWidth={2} aria-hidden="true" />
          {label}
        </Link>
      ))}
    </aside>
  );
}
