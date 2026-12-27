import { Link, useLocation } from "@tanstack/react-router";
import { groupBadgeCount, groupHome, isGroupActive, NAV_GROUPS, useNavBadges } from "../nav";
import NavCount from "./NavCount";

export default function AdminBottomNav() {
  const { pathname } = useLocation();
  const badges = useNavBadges();

  return (
    <nav data-aurum-bottom-nav aria-label="Menu utama" className="aurum-dock">
      <div className="flex w-full gap-0.5">
        {NAV_GROUPS.map((group) => {
          const active = isGroupActive(group, pathname);
          const count = groupBadgeCount(group, badges);
          return (
            <Link
              key={group.key}
              to={groupHome(group)}
              aria-label={group.label}
              aria-current={active ? "page" : undefined}
              className="aurum-dock__item"
            >
              <span className="relative">
                <group.Icon size={20} aria-hidden="true" />
                <NavCount count={count} className="absolute -top-1.5 -right-2.5" />
              </span>
              <span className="aurum-dock__label">{group.short ?? group.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
