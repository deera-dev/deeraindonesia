import { Link, useLocation } from "@tanstack/react-router";
import { Banknote, HandCoins, House, type LucideIcon, Users, Wallet } from "lucide-react";

export const NAV_ITEMS: {
  to: "/" | "/gajian" | "/kasbon" | "/pettycash" | "/karyawan";
  exact: boolean;
  label: string;
  short?: string;
  Icon: LucideIcon;
}[] = [
  { to: "/", exact: true, label: "Beranda", Icon: House },
  { to: "/gajian", exact: false, label: "Gajian", Icon: Wallet },
  { to: "/kasbon", exact: false, label: "Kasbon", Icon: HandCoins },
  { to: "/pettycash", exact: false, label: "Petty Cash", short: "Kas", Icon: Banknote },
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
    <div className="flex w-full gap-0.5">
      {NAV_ITEMS.map(({ to, exact, label, short, Icon }) => {
        const active = isActive(to, exact);
        return (
          <Link
            key={to}
            to={to}
            aria-label={label}
            aria-current={active ? "page" : undefined}
            className="aurum-dock__item"
          >
            <Icon size={20} strokeWidth={2} aria-hidden="true" />
            <span className="aurum-dock__label">{short ?? label}</span>
          </Link>
        );
      })}
    </div>
  );
}
