import { SearchField } from "@deera/shared/components/search";
import { Link, useLocation } from "@tanstack/react-router";
import { useState } from "react";
import { NotifBell } from "../../features/notifikasi";
import { groupBadgeCount, isGroupActive, isPageActive, NAV_GROUPS, useNavBadges } from "../nav";
import NavCount from "./NavCount";
import ProfileMenu from "./ProfileMenu";

export default function AdminSidebar() {
  const { pathname } = useLocation();
  const badges = useNavBadges();
  const [closed, setClosed] = useState<Record<string, boolean>>({});

  return (
    <aside className="hidden md:flex fixed left-0 top-0 bottom-0 z-40 w-64 flex-col bg-aurum-surface border-r border-aurum-border">
      <div className="px-5 py-3 border-b border-aurum-border flex items-center justify-between gap-2">
        <span className="font-display text-aurum-accent text-2xl leading-none">DEERA</span>
        <div className="flex items-center gap-1">
          <NotifBell />
          <ProfileMenu />
        </div>
      </div>

      <SearchField className="mx-3 mt-3" />

      <nav aria-label="Menu utama" className="flex-1 overflow-y-auto py-3">
        {NAV_GROUPS.map((group) => {
          const active = isGroupActive(group, pathname);
          if (group.pages.length === 0) {
            return (
              <Link
                key={group.key}
                to={group.to}
                aria-current={active ? "page" : undefined}
                className={`mx-3 mb-2 flex items-center gap-3 px-3 py-2.5 rounded-lg font-body text-sm font-semibold ${
                  active
                    ? "bg-aurum-accent-soft text-aurum-accent"
                    : "text-aurum-text hover:bg-aurum-surface-raised"
                }`}
              >
                <group.Icon size={22} aria-hidden="true" />
                {group.label}
              </Link>
            );
          }
          const isOpen = !closed[group.key];
          return (
            <div key={group.key} className="mb-2">
              <button
                type="button"
                onClick={() => setClosed((c) => ({ ...c, [group.key]: isOpen }))}
                aria-expanded={isOpen}
                className={`w-[calc(100%-1.5rem)] mx-3 flex items-center gap-3 px-3 py-2.5 rounded-lg font-body text-sm font-semibold hover:bg-aurum-surface-raised ${
                  active ? "text-aurum-accent" : "text-aurum-text"
                }`}
              >
                <group.Icon size={22} aria-hidden="true" />
                <span className="flex-1 text-left">{group.label}</span>
                {!isOpen && <NavCount count={groupBadgeCount(group, badges)} />}
                <svg
                  viewBox="0 0 16 16"
                  width="14"
                  height="14"
                  aria-hidden="true"
                  className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
                >
                  <path
                    d="M4 6l4 4 4-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
              {isOpen &&
                group.pages.map((page) => {
                  const pageActive = isPageActive(page, pathname);
                  return (
                    <Link
                      key={page.to}
                      to={page.to}
                      aria-current={pageActive ? "page" : undefined}
                      className={`ml-12 mr-3 flex items-center justify-between gap-2 px-3 py-2 rounded-lg font-body text-sm ${
                        pageActive
                          ? "bg-aurum-accent-soft text-aurum-accent font-semibold"
                          : "text-aurum-text-muted hover:text-aurum-text hover:bg-aurum-surface-raised"
                      }`}
                    >
                      <span>{page.label}</span>
                      <NavCount count={page.badgeKey ? badges[page.badgeKey] : 0} />
                    </Link>
                  );
                })}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
