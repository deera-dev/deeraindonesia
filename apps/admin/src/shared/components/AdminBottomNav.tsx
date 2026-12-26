import { Link, useLocation } from "@tanstack/react-router";
import { groupBadgeCount, groupHome, isGroupActive, NAV_GROUPS, useNavBadges } from "../nav";
import NavCount from "./NavCount";

export default function AdminBottomNav() {
  const { pathname } = useLocation();
  const badges = useNavBadges();

  return (
    <nav
      data-aurum-bottom-nav
      aria-label="Menu utama"
      className="fixed bottom-0 left-0 right-0 z-40 bg-aurum-surface border-t border-aurum-border pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="flex h-16">
        {NAV_GROUPS.map((group) => {
          const active = isGroupActive(group, pathname);
          const count = groupBadgeCount(group, badges);
          return (
            <Link
              key={group.key}
              to={groupHome(group)}
              aria-current={active ? "page" : undefined}
              className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-1 transition-colors ${
                active ? "text-aurum-accent" : "text-aurum-text-muted hover:text-aurum-text"
              }`}
            >
              <span className="relative">
                <group.Icon size={22} aria-hidden="true" />
                <NavCount count={count} className="absolute -top-1.5 -right-2.5" />
              </span>
              <span className="font-body text-[10px] font-semibold leading-none truncate max-w-full px-0.5">
                {group.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
