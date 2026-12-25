import { Link, useLocation } from "@tanstack/react-router";
import { Banknote, HandCoins, House, type LucideIcon, Users, Wallet } from "lucide-react";

export const NAV_ITEMS: {
  to: "/" | "/gajian" | "/kasbon" | "/pettycash" | "/karyawan";
  exact: boolean;
  label: string;
  Icon: LucideIcon;
}[] = [
  { to: "/", exact: true, label: "Beranda", Icon: House },
  { to: "/gajian", exact: false, label: "Gajian", Icon: Wallet },
  { to: "/kasbon", exact: false, label: "Kasbon", Icon: HandCoins },
  { to: "/pettycash", exact: false, label: "Petty Cash", Icon: Banknote },
  { to: "/karyawan", exact: false, label: "Karyawan", Icon: Users },
];

export function useIsNavActive() {
  const { pathname } = useLocation();
  return (to: string, exact: boolean) =>
    exact ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);
}

export default function FinanceBottomNav() {
  const isActive = useIsNavActive();

  return (
    <div className="flex h-16">
      {NAV_ITEMS.map(({ to, exact, label, Icon }) => {
        const active = isActive(to, exact);
        return (
          <Link
            key={to}
            to={to}
            aria-current={active ? "page" : undefined}
            className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-1 transition-colors ${
              active ? "text-aurum-accent" : "text-aurum-text-muted hover:text-aurum-text"
            }`}
          >
            <Icon size={22} strokeWidth={1.8} aria-hidden="true" />
            <span className="font-body text-xs font-semibold leading-none">{label}</span>
          </Link>
        );
      })}
    </div>
  );
}
